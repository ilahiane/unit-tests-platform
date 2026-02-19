import React from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import Landing from "../pages/public/Landing";
import Login from "../pages/public/Login";
import RegisterStudent from "../pages/public/RegisterStudent";
import { AppShell } from "../components/layout/AppShell";
import { getTokens, clearTokens } from "../api/auth";
import { api } from "../api/client";

import StudentDashboard from "../pages/student/Dashboard";
import TakeTest from "../pages/student/TakeTest";
import ReviewSubmit from "../pages/student/ReviewSubmit";
import Result from "../pages/student/Result";
import History from "../pages/student/History";

import TeacherDashboard from "../pages/teacher/Dashboard";
import Tests from "../pages/teacher/Tests";
import CreateTest from "../pages/teacher/CreateTest";
import Attempts from "../pages/teacher/Attempts";
import AttemptDetail from "../pages/teacher/AttemptDetail";

import AdminDashboard from "../pages/admin/Dashboard";
import Levels from "../pages/admin/Levels";
import Groups from "../pages/admin/Groups";
import Subjects from "../pages/admin/Subjects";
import Units from "../pages/admin/Units";
import Questions from "../pages/admin/Questions";
import Users from "../pages/admin/Users";
import Analytics from "../pages/admin/Analytics";

type Role = "ADMIN" | "TEACHER" | "STUDENT";

type Me = {
  id: number;
  full_name: string;
  email: string;
  role: Role;
  group_id?: number | null;
};

// ✅ decode role from JWT (no lib)
function decodeJwtPayload(token: string): any {
  try {
    const part = token.split(".")[1];
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

async function loadMe(): Promise<Me | null> {
  const t = getTokens();
  if (!t?.access_token) return null;

  const payload = decodeJwtPayload(t.access_token);
  const role = payload?.role as Role | undefined;

  try {
    if (role === "ADMIN") {
      const { data } = await api.get("/admin/me");
      return data as Me;
    }
    if (role === "TEACHER") {
      const { data } = await api.get("/teacher/me");
      return data as Me;
    }
    const { data } = await api.get("/student/me");
    return data as Me;
  } catch {
    clearTokens();
    return null;
  }
}

function Protected({
  roles,
  children,
}: {
  roles?: Role[];
  children: React.ReactNode;
}) {
  const [me, setMe] = React.useState<Me | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    loadMe().then((x) => {
      setMe(x);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="p-6">Loading...</div>;
  if (!me) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(me.role)) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export const router = createBrowserRouter([
  { path: "/", element: <Landing /> },
  { path: "/login", element: <Login /> },
  { path: "/register", element: <RegisterStudent /> },

  {
    path: "/app",
    element: (
      <Protected>
        <AppShell />
      </Protected>
    ),
    children: [
      // Student
      { path: "student", element: <Protected roles={["STUDENT"]}><StudentDashboard /></Protected> },
      { path: "student/tests/:testId", element: <Protected roles={["STUDENT"]}><TakeTest /></Protected> },
      { path: "student/attempts/:attemptId/review", element: <Protected roles={["STUDENT"]}><ReviewSubmit /></Protected> },
      { path: "student/attempts/:attemptId/result", element: <Protected roles={["STUDENT"]}><Result /></Protected> },
      { path: "student/history", element: <Protected roles={["STUDENT"]}><History /></Protected> },

      // Teacher
      { path: "teacher", element: <Protected roles={["TEACHER", "ADMIN"]}><TeacherDashboard /></Protected> },
      { path: "teacher/tests", element: <Protected roles={["TEACHER", "ADMIN"]}><Tests /></Protected> },
      { path: "teacher/tests/create", element: <Protected roles={["TEACHER", "ADMIN"]}><CreateTest /></Protected> },
      { path: "teacher/tests/:testId/attempts", element: <Protected roles={["TEACHER", "ADMIN"]}><Attempts /></Protected> },
      { path: "teacher/attempts/:attemptId", element: <Protected roles={["TEACHER", "ADMIN"]}><AttemptDetail /></Protected> },

      // Admin
      { path: "admin", element: <Protected roles={["ADMIN"]}><AdminDashboard /></Protected> },
      { path: "admin/levels", element: <Protected roles={["ADMIN"]}><Levels /></Protected> },
      { path: "admin/groups", element: <Protected roles={["ADMIN"]}><Groups /></Protected> },
      { path: "admin/subjects", element: <Protected roles={["ADMIN"]}><Subjects /></Protected> },
      { path: "admin/units", element: <Protected roles={["ADMIN"]}><Units /></Protected> },
      { path: "admin/questions", element: <Protected roles={["ADMIN"]}><Questions /></Protected> },
      { path: "admin/users", element: <Protected roles={["ADMIN"]}><Users /></Protected> },
      { path: "admin/analytics", element: <Protected roles={["ADMIN"]}><Analytics /></Protected> },
    ],
  },
]);
