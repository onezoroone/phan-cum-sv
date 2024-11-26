import { NextResponse } from "next/server";
import path from "path";
import fs from "fs";

const FILE_PATH = path.join(process.cwd(), "result.json");

export async function GET(request: Request) {
    try {
        if (!fs.existsSync(FILE_PATH)) {
            return NextResponse.json({ message: "Tạm thời chưa có kết quả của bạn!" }, { status: 200 });
        }

        const fileContent = fs.readFileSync(FILE_PATH, "utf-8");
        const existingData = JSON.parse(fileContent);

        const url = new URL(request.url);
        const studentId = url.searchParams.get("studentId");

        if (!studentId) {
            return NextResponse.json({ message: "Vui lòng cung cấp mã sinh viên!" }, { status: 200 });
        }

        let foundGroup: string | null = null;
        let membersName: string | null = null;
        for (const [group, students] of Object.entries(existingData) as [string, { studentId: string; fullName: string }[]][]) {
            if (students.some((student) => student.studentId === studentId)) {
                foundGroup = group;
                membersName = students.filter((student) => student.studentId !== studentId).map((student) => student.fullName).join(", ");
                break;
            }
        }

        if (foundGroup) {
            return NextResponse.json({ message: `${foundGroup}`, membersName: membersName }, { status: 200 });
        } else {
            return NextResponse.json({ message: `Không tìm thấy ${studentId} trong bất kỳ nhóm nào.` }, { status: 200 });
        }
    
    } catch (error: unknown) {
        if (error instanceof Error) {
            return NextResponse.json({ message: error.message }, { status: 500 });
        } else {
            return NextResponse.json({ message: "Lỗi không xác định từ máy chủ." }, { status: 500 });
        }
    }
}
