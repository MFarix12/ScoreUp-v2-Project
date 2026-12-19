import { Link, usePage } from "@inertiajs/react";
import * as Dialog from "@radix-ui/react-dialog";
import {
    BarChart3,
    BookOpen,
    CalendarDays,
    ChevronsLeft,
    ChevronsRight,
    ClipboardCheck,
    ClipboardList,
    Gauge,
    History,
    Layers3,
    LogOut,
    Medal,
    Megaphone,
    Menu,
    Swords,
    Trophy,
    UserRound,
    UserRoundCog,
    UsersRound,
    X,
} from "lucide-react";
import type { ReactElement, ReactNode } from "react";
import { useEffect, useState, useSyncExternalStore } from "react";
import AppearanceTabs from "@/components/appearance-tabs";
import AppLogoIcon from "@/components/app-logo-icon";
import { ScoreUpLogo } from "@/components/scoreup/scoreup-logo";
import { moveStaffCardGlow } from "@/components/scoreup/staff-card";
import { StaffAvatar } from "@/components/scoreup/staff-avatar";
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import type { User } from "@/types";
import SettingsSidebar from "./settings/sidebar";
import "../../css/scoreup-workspace.css";
import "../../css/scoreup-workspace-typography.css";

const adminLinks = [
    { label: "Dashboard", href: "/dashboard", icon: Gauge },
    { label: "Games Editions", href: "/admin/editions", icon: CalendarDays },
    { label: "Sports", href: "/admin/sports", icon: Trophy },
    { label: "Teams", href: "/admin/teams", icon: UsersRound },
    { label: "Venues", href: "/admin/venues", icon: Layers3 },
    { label: "Competitions", href: "/admin/competitions", icon: Swords },
    { label: "Participants", href: "/admin/participants", icon: UsersRound },
    { label: "Tournament", href: "/admin/tournaments", icon: Trophy },
    { label: "Matches", href: "/admin/matches", icon: CalendarDays },
    { label: "Results", href: "/admin/results", icon: ClipboardList },
    { label: "Standings", href: "/admin/standings", icon: BarChart3 },
    { label: "Medal Table", href: "/admin/medals", icon: Medal },
    { label: "Rules", href: "/admin/rules", icon: BookOpen },
    { label: "Announcements", href: "/admin/announcements", icon: Megaphone },
    {
        label: "Users",
        href: "/admin/technician-assignments",
        icon: UserRoundCog,
    },
];

const technicianLinks = [
    { label: "Dashboard", href: "/dashboard", icon: Gauge },
    { label: "Matches", href: "/technician/matches", icon: ClipboardCheck },
    { label: "Result History", href: "/technician/results", icon: History },
];

const profileUrl = "/settings/profile";
const sidebarStorageKey = "scoreup.workspace.sidebar-collapsed";
const appTitleSuffix = " - " + (import.meta.env.VITE_APP_NAME || "ScoreUp");

function subscribeToTitle(notify: () => void) {
    const observer = new MutationObserver(notify);
    observer.observe(document.head, {
        childList: true,
        subtree: true,
        characterData: true,
    });
    return () => observer.disconnect();
}

function readPageTitle() {
    return document.title.endsWith(appTitleSuffix)
        ? document.title.slice(0, -appTitleSuffix.length)
        : document.title;
}

function SidebarTooltip({
    label,
    enabled,
    children,
}: {
    label: string;
    enabled: boolean;
    children: ReactElement;
}) {
    return enabled ? (
        <Tooltip>
            <TooltipTrigger asChild>{children}</TooltipTrigger>
            <TooltipContent side="right" sideOffset={10}>
                {label}
            </TooltipContent>
        </Tooltip>
    ) : (
        children
    );
}

function WorkspaceSidebar({
    admin,
    path,
    collapsed = false,
    settingsActive,
    onCollapse,
    onClose,
}: {
    admin: boolean;
    path: string;
    collapsed?: boolean;
    settingsActive: boolean;
    onCollapse?: () => void;
    onClose?: () => void;
}) {
    const role = admin ? "Administrator" : "Sports Technician";
    const links = admin ? adminLinks : technicianLinks;

    function navLink({ label, href, icon: Icon }: (typeof links)[number]) {
        const active =
            path === href ||
            path.startsWith(href + "/") ||
            (path.startsWith("/competitions/") &&
                href ===
                    (admin ? "/admin/tournaments" : "/technician/matches"));

        return (
            <SidebarTooltip key={href} label={label} enabled={collapsed}>
                <Link
                    href={href}
                    onClick={onClose}
                    aria-label={label}
                    aria-current={active ? "page" : undefined}
                    className="scoreup-side-link"
                >
                    <Icon aria-hidden="true" />
                    {!collapsed && <span>{label}</span>}
                </Link>
            </SidebarTooltip>
        );
    }

    return (
        <div className="scoreup-side" data-collapsed={collapsed}>
            <div className="scoreup-side-brand">
                <Link
                    className="scoreup-side-home"
                    href="/dashboard"
                    onClick={onClose}
                    aria-label="ScoreUp dashboard"
                >
                    {collapsed ? (
                        <AppLogoIcon className="size-9" />
                    ) : (
                        <ScoreUpLogo className="scoreup-side-logo" />
                    )}
                </Link>
                {onCollapse && (
                    <button
                        type="button"
                        className="scoreup-shell-button scoreup-collapse-button"
                        aria-label={
                            collapsed ? "Expand sidebar" : "Collapse sidebar"
                        }
                        aria-expanded={!collapsed}
                        onClick={onCollapse}
                    >
                        {collapsed ? (
                            <ChevronsRight aria-hidden="true" />
                        ) : (
                            <ChevronsLeft aria-hidden="true" />
                        )}
                    </button>
                )}
                {onClose && (
                    <Dialog.Close
                        className="scoreup-shell-button scoreup-collapse-button"
                        aria-label="Close navigation"
                    >
                        <X aria-hidden="true" />
                    </Dialog.Close>
                )}
            </div>
            <nav
                aria-label={role + " navigation"}
                className="scoreup-side-nav"
                tabIndex={0}
            >
                {links.map(navLink)}
            </nav>
            <div className="scoreup-side-footer">
                <nav
                    aria-label="Account settings"
                    className="scoreup-side-account"
                >
                    <SidebarTooltip label="My Profile" enabled={collapsed}>
                        <Link
                            href={profileUrl}
                            onClick={onClose}
                            aria-label="My Profile"
                            aria-current={
                                settingsActive
                                    ? path === profileUrl
                                        ? "page"
                                        : "location"
                                    : undefined
                            }
                            className="scoreup-side-link"
                        >
                            <UserRound aria-hidden="true" />
                            {!collapsed && <span>My Profile</span>}
                        </Link>
                    </SidebarTooltip>
                </nav>
                <AppearanceTabs compact iconOnly={collapsed} />
                <SidebarTooltip label="Logout" enabled={collapsed}>
                    <Link
                        href="/logout"
                        method="post"
                        as="button"
                        aria-label="Logout"
                        className="scoreup-side-link"
                    >
                        <LogOut aria-hidden="true" />
                        {!collapsed && <span>Logout</span>}
                    </Link>
                </SidebarTooltip>
            </div>
        </div>
    );
}

function WorkspaceProfile({ user, role }: { user?: User; role: string }) {
    const name = user?.name ?? "ScoreUp staff";

    return (
        <div className="scoreup-profile-display" title={name + " · " + role}>
            <StaffAvatar user={user} />
            <span className="scoreup-profile-identity">
                <span>{name}</span>
                <small>{role}</small>
            </span>
        </div>
    );
}

export default function ScoreUpStaffLayout({
    children,
}: {
    children: ReactNode;
}) {
    const page = usePage();
    const user = page.props.auth.user;
    const admin = user?.role === "admin";
    const role = admin ? "Administrator" : "Sports Technician";
    const currentPath = page.url.split("?")[0];
    const path = currentPath === "/technician" ? "/dashboard" : currentPath;
    const settingsActive = page.component.startsWith("settings/");
    const title = useSyncExternalStore(
        subscribeToTitle,
        readPageTitle,
        () => "ScoreUp",
    );
    const pageTitle = path === "/dashboard" ? "Dashboard" : title;
    const [open, setOpen] = useState(false);
    const [collapsed, setCollapsed] = useState(
        () =>
            typeof window !== "undefined" &&
            localStorage.getItem(sidebarStorageKey) === "true",
    );

    useEffect(() => {
        const desktop = window.matchMedia("(min-width: 64rem)");
        function closeOnDesktop() {
            if (desktop.matches) setOpen(false);
        }
        desktop.addEventListener("change", closeOnDesktop);
        return () => desktop.removeEventListener("change", closeOnDesktop);
    }, []);

    function toggleSidebar() {
        const next = !collapsed;
        setCollapsed(next);
        localStorage.setItem(sidebarStorageKey, String(next));
    }

    return (
        <div
            className="scoreup-workspace"
            data-collapsed={collapsed}
            data-settings={settingsActive}
        >
            <aside
                className="scoreup-side-desktop"
                aria-label="Workspace sidebar"
            >
                <WorkspaceSidebar
                    admin={admin}
                    path={path}
                    settingsActive={settingsActive}
                    collapsed={collapsed}
                    onCollapse={toggleSidebar}
                />
            </aside>
            <div className="scoreup-workspace-body">
                <header className="scoreup-workspace-header">
                    <div className="scoreup-workspace-page">
                        <Dialog.Root open={open} onOpenChange={setOpen}>
                            <Dialog.Trigger
                                className="scoreup-shell-button scoreup-drawer-trigger"
                                aria-label="Open navigation"
                            >
                                <Menu aria-hidden="true" />
                            </Dialog.Trigger>
                            <Dialog.Portal>
                                <Dialog.Overlay className="scoreup-drawer-overlay" />
                                <Dialog.Content
                                    className="scoreup-drawer"
                                    aria-describedby={undefined}
                                >
                                    <Dialog.Title className="sr-only">
                                        {role} navigation
                                    </Dialog.Title>
                                    <WorkspaceSidebar
                                        admin={admin}
                                        path={path}
                                        settingsActive={settingsActive}
                                        onClose={() => setOpen(false)}
                                    />
                                </Dialog.Content>
                            </Dialog.Portal>
                        </Dialog.Root>
                        <h1
                            className="scoreup-workspace-title"
                            title={pageTitle}
                        >
                            {pageTitle}
                        </h1>
                    </div>
                    {!settingsActive && (
                        <WorkspaceProfile user={user} role={role} />
                    )}
                </header>
                {settingsActive && <SettingsSidebar />}
                <main
                    id="main-content"
                    className="scoreup-workspace-main"
                    scroll-region=""
                    onPointerMove={moveStaffCardGlow}
                >
                    <div
                        className={
                            settingsActive
                                ? "scoreup-workspace-content scoreup-settings-content"
                                : "scoreup-workspace-content"
                        }
                    >
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}
