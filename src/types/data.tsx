export interface itemData{
    id: number;
    charMark: string;
    mark: number;
    markQT: number;
    isCounted: boolean;
    mark4: number;
    markTHI: number;
    subject: Subject;
}

export interface person{
    fullName: string;
    email: string;
    address: string;
    data: itemData[];
    favorite: string;
}

export interface list{
    displayName: string;
    children?: list[];
    listProgramSubject?: Subject[] | null;
}

export interface Subject{
    charMark: string | null;
    subjectMark: number | null;
    displaySubjectName: string;
}
