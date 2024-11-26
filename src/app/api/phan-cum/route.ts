import { NextResponse } from "next/server";
import path from 'path';
import fs from 'fs';
import { person } from "@/types/data";


const FILE_PATH = path.join(process.cwd(), 'data.json');
const RESULT_PATH = path.join(process.cwd(), 'result.json');

function shuffleArray(array: string[]) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

export async function POST() {
    if (!fs.existsSync(FILE_PATH)) {
        return NextResponse.json({ message: "Chưa có dữ liệu của bất kì ai!" }, { status: 404 });
    }
    try{
        if (fs.existsSync(RESULT_PATH)) {
            fs.unlinkSync(RESULT_PATH);
        }
        const rawData = fs.readFileSync(FILE_PATH, 'utf-8');
        const allData: Record<string, person> = JSON.parse(rawData);
        const studentKeys = Object.keys(allData);

        if (studentKeys.length === 0) {
            return NextResponse.json({ message: "Chưa có dữ liệu của bất kì ai!" }, { status: 400 });
        }
        const shuffledKeys = shuffleArray(studentKeys);

        const groups: Record<string, { studentId: string; fullName: string }[]> = {
            'Nhóm 1': [],
            'Nhóm 2': [],
            'Nhóm 3': [],
            'Nhóm 4': []
        };

        shuffledKeys.forEach((key, index) => {
            const groupIndex = index % 4;
            groups[`Nhóm ${groupIndex + 1}`].push({
                studentId: key,
                fullName: allData[key].fullName,
            });
        });

        const overflowKeys = Object.keys(groups).filter(group => groups[group].length > 5);
        overflowKeys.forEach(groupKey => {
            while (groups[groupKey].length > 5) {
                const studentToMove = groups[groupKey].pop();
                if (studentToMove) {
                    const targetGroupKey = Object.keys(groups).find(
                        key => groups[key].length < 5 && key !== groupKey
                    );
        
                    if (targetGroupKey) {
                        groups[targetGroupKey].push(studentToMove);
                    }
                }
            }
        });

        fs.writeFileSync(RESULT_PATH, JSON.stringify(groups, null, 2), 'utf-8');

        const message = Object.keys(groups).map(groupKey => {
            return `${groupKey}: ${groups[groupKey].map(student => student.fullName).join(', ')}`
        }).join('<br>');
        const response = NextResponse.json({ message: message }, { status: 200 });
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