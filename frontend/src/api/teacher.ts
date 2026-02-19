// src/api/teacher.ts
import { api } from "./client";

export type Level = { id: number; code: string; name: string; cycle: string };
export type Subject = { id: number; name: string };
export type Group = { id: number; level_id: number; name: string; code: string; is_active?: boolean };
export type Unit = { id: number; level_id: number; subject_id: number; title: string; order_index: number };

export type TestOut = {
  id: number;
  title: string; // ✅ NEW
  teacher_id: number;
  unit_id: number;
  n_questions: number;
  open_at?: string | null;
  close_at?: string | null;
  is_active: boolean;
  created_at: string;
  group_ids: number[];
};

export type CreateTestPayload = {
  title: string; // ✅ NEW
  unit_id: number;
  group_ids: number[];
  n_questions: number;
  open_at?: string | null;
  close_at?: string | null;
  is_active: boolean;
};

export type TestAttemptRow = {
  attempt_id: number | null;
  test_id: number;
  student_id: number;
  student_name: string;
  student_email: string;
  group_id: number | null;
  group_name: string;
  status: "SUBMITTED" | "STARTED" | "NOT_STARTED" | string;
  score: number | null;
  started_at: string | null;
  submitted_at: string | null;
};

export type AttemptReviewOut = {
  attempt: {
    id: number;
    test_id: number;
    student_id: number;
    status: string;
    score: number | null;
    started_at: string;
    submitted_at: string | null;
  };
  items: Array<{
    order_index: number;
    question_id: number;
    type: "TF" | "SINGLE" | "MULTI";
    statement: string;
    options: any;
    image_url?: string | null;
    student_answer: any;
    correct_answer: any;
    is_correct: boolean | null;
    explanation: string;
  }>;
};

export async function myLevels() {
  const { data } = await api.get<Level[]>("/teacher/my/levels");
  return data;
}

export async function mySubjects(level_id?: number) {
  const params = level_id ? { level_id } : undefined;
  const { data } = await api.get<Subject[]>("/teacher/my/subjects", { params });
  return data;
}

export async function myGroups(level_id: number, subject_id: number) {
  const { data } = await api.get<Group[]>("/teacher/my/groups", { params: { level_id, subject_id } });
  return data;
}

export async function myUnits(level_id: number, subject_id: number) {
  const { data } = await api.get<Unit[]>("/teacher/my/units", { params: { level_id, subject_id } });
  return data;
}

export async function createTest(payload: CreateTestPayload) {
  const { data } = await api.post<TestOut>("/teacher/tests", payload);
  return data;
}

export async function listTests() {
  const { data } = await api.get<TestOut[]>("/teacher/tests");
  return data;
}

export async function testAttempts(test_id: number) {
  const { data } = await api.get<TestAttemptRow[]>(`/teacher/tests/${test_id}/attempts`);
  return data;
}

export async function attemptDetail(attempt_id: number) {
  const { data } = await api.get<AttemptReviewOut>(`/teacher/attempts/${attempt_id}`);
  return data;
}
