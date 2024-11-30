import { NextResponse } from "next/server";
import path from 'path';
import fs from 'fs';
import { Group, person } from "@/types/data";


const FILE_PATH = path.join(process.cwd(), 'data.json');
const RESULT_PATH = path.join(process.cwd(), 'result.json');


function calculateSkillScores(studentData: any) {
    // Tính điểm lập trình
    const programmingSubjects = [
        ...getSubjectsFromCategory(studentData, "Kiến thức cơ sở khối ngành"),
        ...getSubjectsFromCategory(studentData, "Kiến thức cơ sở ngành"),
        ...getSubjectsFromCategory(studentData, "Kiến thức ngành"),
        ...getSubjectsFromCategory(studentData, "Kiến thức tự chọn")
    ];
    const programmingScore = calculateAverageScore(programmingSubjects, studentData.programming);

    // Tính điểm thuyết trình
    const presentationSubjects = [
        getSubjectByName(studentData, "Kỹ năng mềm và tinh thần khởi nghiệp"),
        getSubjectByName(studentData, "Phân tích và thiết kế hệ thống thông tin"),
        getSubjectByName(studentData, "Quản trị hệ thống thông tin"),
        getSubjectByName(studentData, "Quản lý dự án công nghệ thông tin")
    ].filter(Boolean);
    const presentationScore = calculateAverageScore(presentationSubjects, studentData.presentation);

    // Tính điểm làm báo cáo
    const reportingSubjects = [
        ...getPoliticalSubjects(studentData),
        getSubjectByName(studentData, "Quản lý dự án công nghệ thông tin"),
        getSubjectByName(studentData, "Phân tích và thiết kế hệ thống thông tin")
    ].filter(Boolean);
    const reportingScore = calculateAverageScore(reportingSubjects, studentData.reporting);

    // Tính điểm nghiên cứu
    const researchSubjects = [
        getSubjectByName(studentData, "Quản trị hệ thống thông tin"),
        getSubjectByName(studentData, "Mạng máy tính"),
        getSubjectByName(studentData, "Công nghệ phần mềm"),
        getSubjectByName(studentData, "Linux và phần mềm mã nguồn mở"),
        getSubjectByName(studentData, "Nguyên lý hệ điều hành"),
        getSubjectByName(studentData, "Kiến trúc máy tính")
    ].filter(Boolean);
    const researchScore = calculateAverageScore(researchSubjects, studentData.research);

    return {
        programming: programmingScore,
        presentation: presentationScore,
        reporting: reportingScore,
        research: researchScore
    };
}

function getSubjectsFromCategory(data: any, categoryName: string) {
    const category = data.data
        .find((item: any) => item.displayName === "Giáo dục chuyên nghiệp")
        ?.children
        .find((child: any) => child.displayName === categoryName);
    
    return category?.listProgramSubject || [];
}

function getPoliticalSubjects(data: any) {
    return data.data
        .find((item: any) => item.displayName === "Giáo dục đại cương")
        ?.children
        .find((child: any) => child.displayName === "Lý luận chính trị")
        ?.listProgramSubject || [];
}

function getSubjectByName(data: any, subjectName: string) {
    for (const category of data.data) {
        if (category.children) {
            for (const child of category.children) {
                const subject = child.listProgramSubject?.find(
                    (s: any) => s.displaySubjectName === subjectName
                );
                if (subject) return subject;
            }
        }
    }
    return null;
}

// Tính trung bình cộng điểm của các môn học
function calculateAverageScore(subjects: any[], selfAssessment: number) {
    // Nếu đã học môn đấy và có điểm trên hệ thống
    const validSubjects = subjects.filter(s => s?.subjectMark !== null);
    if (validSubjects.length === 0) return selfAssessment || 0;
    
    const avgSubjectScore = validSubjects.reduce((sum, s) => sum + s.subjectMark, 0) / validSubjects.length;
    return (avgSubjectScore + (selfAssessment || 0)) / 2;
}

function assignGroupsBySkills(students: any[], groups: any[], allData: any, minMembersPerGroup: number) {
    // Sắp xếp sinh viên theo điểm lập trình giảm dần
    const studentScores = students.map(studentId => ({
        id: studentId,
        scores: calculateSkillScores(allData[studentId])
    }))
    .sort((a, b) => b.scores.programming - a.scores.programming);

    const totalStudents = studentScores.length;
    const minTotalNeeded = groups.length * minMembersPerGroup;

    // Kiểm tra xem có đủ sinh viên để phân bố không
    if (totalStudents < minTotalNeeded) {
        throw new Error("Không đủ sinh viên để phân bố tối thiểu 4 người/nhóm");
    }

    let currentGroupIndex = 0;
    for (let i = 0; i < Math.min(studentScores.length, groups.length * 4); i++) {
        const student = studentScores[i];
        const scores = student.scores;
        
        // Tính matchScore cho nhóm hiện tại
        const topic = groups[currentGroupIndex].topic.toLowerCase();
        let matchScore = scores.programming * 0.4;

        if (topic.includes('kinh doanh')) {
            matchScore += scores.presentation * 0.3 + scores.research * 0.2 + scores.reporting * 0.1;
        } else if (topic.includes('tìm kiếm')) {
            matchScore += scores.research * 0.3 + scores.presentation * 0.2 + scores.reporting * 0.1;
        } else {
            matchScore += scores.presentation * 0.3 + scores.research * 0.2 + scores.reporting * 0.1;
        }

        groups[currentGroupIndex].members.push({
            msv: student.id,
            name: allData[student.id].fullName,
            gender: allData[student.id].gender,
            score: matchScore
        });

        // Chuyển sang nhóm tiếp theo sau khi thêm sinh viên
        if ((i + 1) % 4 === 0) {
            currentGroupIndex = (currentGroupIndex + 1) % groups.length;
        }
    }

    // Phân bố sinh viên còn dư vào nhóm ít người nhất
    if (studentScores.length > groups.length * 4) {
        for (let i = groups.length * 4; i < studentScores.length; i++) {
            const student = studentScores[i];
            
            // Tìm nhóm có ít thành viên nhất
            const targetGroup = groups
                .filter(g => g.members.length < 5)
                .sort((a, b) => a.members.length - b.members.length)[0];

            if (targetGroup) {
                const scores = student.scores;
                const topic = targetGroup.topic.toLowerCase();
                let matchScore = scores.programming * 0.4;
                // Tính toán matchScore tương tự như trên...

                targetGroup.members.push({
                    msv: student.id,
                    name: allData[student.id].fullName,
                    gender: allData[student.id].gender,
                    score: matchScore
                });
            }
        }
    }

    return groups;
}


export async function POST(request: Request) {
    if (!fs.existsSync(FILE_PATH)) {
        return NextResponse.json({ message: "Chưa có dữ liệu của bất kì ai!" }, { status: 404 });
    }
    try{
        const params = await request.json();
        const { data, numberGroup, numberMember, topics, check } = params;
        if (fs.existsSync(RESULT_PATH)) {
            fs.unlinkSync(RESULT_PATH);
        }

        if(check){
            const result = JSON.stringify(data, null, 2);
            fs.writeFileSync(RESULT_PATH, result, 'utf-8');
            const groups = JSON.parse(result);
            return NextResponse.json({ message: 'Cập nhật kết quả thành công.', groups }, { status: 200 });
            
        }
        const rawData = fs.readFileSync(FILE_PATH, 'utf-8');
        const allData: Record<string, person> = JSON.parse(rawData);
        const studentKeys = Object.keys(allData);

        if (studentKeys.length === 0) {
            return NextResponse.json({ message: "Chưa có dữ liệu của bất kì ai!" }, { status: 400 });
        }

        const availableTopics = topics.filter((t: any) => t.value !== "");
        const groups: Group[] = Array.from({ length: numberGroup }, (_, i) => ({
            id: i + 1,
            name: `Nhóm ${i + 1}`,
            topic: availableTopics[i % availableTopics.length].value,
            members: []
        }));

        const sortedGroups = assignGroupsBySkills(studentKeys, groups, allData, numberMember);
        console.log(sortedGroups);

        const result = JSON.stringify(sortedGroups, null, 2);
        fs.writeFileSync(RESULT_PATH, result, 'utf-8');

        const response = NextResponse.json({ message:'Phân nhóm thành công, vui lòng kiểm tra lại kết quả.', groups: sortedGroups }, { status: 200 });
        const baseApi = '*';
        response.headers.set('Access-Control-Allow-Origin', baseApi);

        return response;
    } catch (error: unknown) {
        if (error instanceof Error) {
            return NextResponse.json({ message: error.message }, { status: 500 });
        } else {
            return NextResponse.json({ message: 'Lỗi không xác định từ máy chủ.' }, { status: 500 });
        }
    }
}