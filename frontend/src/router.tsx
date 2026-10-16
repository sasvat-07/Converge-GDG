import { lazy, Suspense, type ComponentType } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import { RedirectIfSignedIn, RequireAdmin, RequireAuth } from "./auth/RouteGuards";
import { Spinner } from "./components/States";
import { AppShell } from "./layout/AppShell";
import { RootLayout } from "./layout/RootLayout";
import { PublicLayout } from "./pages/public/PublicLayout";

/** Route-level code splitting: each page downloads only when first visited. */
function page(loader: () => Promise<Record<string, unknown>>, name: string) {
  const Component = lazy(async () => ({ default: (await loader())[name] as ComponentType }));
  return (
    <Suspense fallback={<Spinner />}>
      <Component />
    </Suspense>
  );
}

const pages = {
  landing: () => import("./pages/public/LandingPage"),
  static: () => import("./pages/public/StaticPages"),
  login: () => import("./pages/auth/LoginPage"),
  register: () => import("./pages/auth/RegisterPage"),
  onboarding: () => import("./pages/onboarding/OnboardingPage"),
  dashboard: () => import("./pages/dashboard/DashboardPage"),
  explore: () => import("./pages/projects/ExplorePage"),
  mine: () => import("./pages/projects/MyProjectsPage"),
  create: () => import("./pages/projects/CreateProjectPage"),
  projectLayout: () => import("./pages/projects/detail/ProjectLayout"),
  projectOverview: () => import("./pages/projects/detail/ProjectOverview"),
  projectTeam: () => import("./pages/projects/detail/ProjectTeam"),
  projectSuggestions: () => import("./pages/projects/detail/ProjectSuggestions"),
  projectSettings: () => import("./pages/projects/detail/ProjectSettings"),
  notifications: () => import("./pages/notifications/NotificationsPage"),
  profile: () => import("./pages/profile/ProfilePage"),
  member: () => import("./pages/profile/MemberPage"),
  settings: () => import("./pages/settings/SettingsLayout"),
  settingsProfile: () => import("./pages/settings/ProfileSettings"),
  settingsResume: () => import("./pages/settings/ResumeSettings"),
  settingsAppearance: () => import("./pages/settings/AppearanceSettings"),
  settingsNotifications: () => import("./pages/settings/NotificationSettings"),
  settingsPrivacy: () => import("./pages/settings/PrivacySettings"),
  settingsData: () => import("./pages/settings/DataSettings"),
  settingsAdmin: () => import("./pages/settings/AdminSettings"),
};

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      {
        element: <PublicLayout />,
        children: [
          { path: "/", element: page(pages.landing, "LandingPage") },
          { path: "/help", element: page(pages.static, "HelpPage") },
          { path: "/guidelines", element: page(pages.static, "GuidelinesPage") },
          { path: "/privacy", element: page(pages.static, "PrivacyPage") },
        ],
      },
      {
        element: <RedirectIfSignedIn />,
        children: [
          { path: "/login", element: page(pages.login, "LoginPage") },
          { path: "/register", element: page(pages.register, "RegisterPage") },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AppShell />,
            children: [
              { path: "/onboarding", element: page(pages.onboarding, "OnboardingPage") },
              { path: "/dashboard", element: page(pages.dashboard, "DashboardPage") },
              { path: "/explore", element: page(pages.explore, "ExplorePage") },
              { path: "/projects/mine", element: page(pages.mine, "MyProjectsPage") },
              { path: "/projects/new", element: page(pages.create, "CreateProjectPage") },
              {
                path: "/projects/:id",
                element: page(pages.projectLayout, "ProjectLayout"),
                children: [
                  { index: true, element: page(pages.projectOverview, "ProjectOverview") },
                  { path: "team", element: page(pages.projectTeam, "ProjectTeam") },
                  { path: "suggestions", element: page(pages.projectSuggestions, "ProjectSuggestions") },
                  { path: "settings", element: page(pages.projectSettings, "ProjectSettings") },
                ],
              },
              { path: "/notifications", element: page(pages.notifications, "NotificationsPage") },
              { path: "/profile", element: page(pages.profile, "ProfilePage") },
              { path: "/u/:userId", element: page(pages.member, "MemberPage") },
              {
                path: "/settings",
                element: page(pages.settings, "SettingsLayout"),
                children: [
                  { index: true, element: <Navigate to="profile" replace /> },
                  { path: "profile", element: page(pages.settingsProfile, "ProfileSettings") },
                  { path: "resume", element: page(pages.settingsResume, "ResumeSettings") },
                  { path: "appearance", element: page(pages.settingsAppearance, "AppearanceSettings") },
                  { path: "notifications", element: page(pages.settingsNotifications, "NotificationSettings") },
                  { path: "privacy", element: page(pages.settingsPrivacy, "PrivacySettings") },
                  { path: "data", element: page(pages.settingsData, "DataSettings") },
                  {
                    element: <RequireAdmin />,
                    children: [{ path: "admin", element: page(pages.settingsAdmin, "AdminSettings") }],
                  },
                  { path: "*", element: <Navigate to="profile" replace /> },
                ],
              },
              { path: "/admin", element: <Navigate to="/settings/admin" replace /> },
              { path: "*", element: page(pages.static, "NotFoundPage") },
            ],
          },
        ],
      },
    ],
  },
]);
