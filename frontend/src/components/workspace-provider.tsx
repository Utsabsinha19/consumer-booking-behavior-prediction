"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { Building2, Check, KeyRound, LogIn, LogOut, ShieldCheck, X } from "lucide-react";
import { loginWorkspace } from "@/lib/api-client";

export const TENANT_OPTIONS = [
  { id: "airline_default_prod", label: "AeroGlobal Flagship (Prod)" },
  { id: "airline_delta_prod", label: "Delta North America (Prod)" },
  { id: "airline_apac_partner", label: "APAC Alliance Hub (Prod)" },
];

export const ROLE_OPTIONS = [
  "Administrator",
  "Revenue Manager",
  "Marketing Operator",
  "Data Scientist",
  "Integration Engineer",
  "Executive Viewer",
] as const;

export type WorkspaceRole = (typeof ROLE_OPTIONS)[number];

interface WorkspaceContextValue {
  tenantId: string;
  setTenantId: (id: string) => void;
  role: WorkspaceRole;
  setRole: (role: WorkspaceRole) => void;
  userName: string;
  userEmail: string;
  isAuthenticated: boolean;
  signIn: (name: string, email: string, role: WorkspaceRole, tenantId: string) => void;
  signOut: () => void;
  openAuthModal: () => void;
}

const STORAGE_KEY = "aerointent_saas_workspace_v1";

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [tenantId, setTenantIdState] = useState("airline_default_prod");
  const [role, setRoleState] = useState<WorkspaceRole>("Administrator");
  const [userName, setUserName] = useState("Client Evaluator");
  const [userEmail, setUserEmail] = useState("ops@aeroglobal.io");
  const [isAuthenticated, setIsAuthenticated] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Modal draft state
  const [draftName, setDraftName] = useState("Client Evaluator");
  const [draftEmail, setDraftEmail] = useState("ops@aeroglobal.io");
  const [draftRole, setDraftRole] = useState<WorkspaceRole>("Administrator");
  const [draftTenant, setDraftTenant] = useState("airline_default_prod");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<{
        tenantId: string;
        role: WorkspaceRole;
        userName: string;
        userEmail: string;
        isAuthenticated: boolean;
      }>;
      if (parsed.tenantId) setTenantIdState(parsed.tenantId);
      if (parsed.role && ROLE_OPTIONS.includes(parsed.role)) setRoleState(parsed.role);
      if (parsed.userName) setUserName(parsed.userName);
      if (parsed.userEmail) setUserEmail(parsed.userEmail);
      if (typeof parsed.isAuthenticated === "boolean") {
        setIsAuthenticated(parsed.isAuthenticated);
      }
    } catch {
      // Ignore corrupt localStorage
    }
  }, []);

  const persist = (next: {
    tenantId: string;
    role: WorkspaceRole;
    userName: string;
    userEmail: string;
    isAuthenticated: boolean;
  }) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota issues
    }
  };

  const setTenantId = (id: string) => {
    setTenantIdState(id);
    persist({ tenantId: id, role, userName, userEmail, isAuthenticated });
  };

  const setRole = (nextRole: WorkspaceRole) => {
    setRoleState(nextRole);
    persist({ tenantId, role: nextRole, userName, userEmail, isAuthenticated });
  };

  const signIn = async (name: string, email: string, nextRole: WorkspaceRole, nextTenant: string) => {
    const cleanName = name.trim() || "Enterprise User";
    const cleanEmail = email.trim() || "user@airline.com";
    try {
      const auth = await loginWorkspace({
        name: cleanName,
        email: cleanEmail,
        role: nextRole,
        tenant_id: nextTenant,
      });
      localStorage.setItem("aerointent_access_token", auth.access_token);
    } catch {
      // Allow offline/cold-start workspace switching even if backend is waking
    }
    setUserName(cleanName);
    setUserEmail(cleanEmail);
    setRoleState(nextRole);
    setTenantIdState(nextTenant);
    setIsAuthenticated(true);
    setAuthModalOpen(false);
    persist({
      tenantId: nextTenant,
      role: nextRole,
      userName: cleanName,
      userEmail: cleanEmail,
      isAuthenticated: true,
    });
  };

  const signOut = () => {
    try {
      localStorage.removeItem("aerointent_access_token");
    } catch {
      // Ignore
    }
    setIsAuthenticated(false);
    setAuthModalOpen(true);
    persist({ tenantId, role, userName, userEmail, isAuthenticated: false });
  };

  const openAuthModal = () => {
    setDraftName(userName);
    setDraftEmail(userEmail);
    setDraftRole(role);
    setDraftTenant(tenantId);
    setAuthModalOpen(true);
  };

  return (
    <WorkspaceContext.Provider
      value={{
        tenantId,
        setTenantId,
        role,
        setRole,
        userName,
        userEmail,
        isAuthenticated,
        signIn,
        signOut,
        openAuthModal,
      }}
    >
      {children}

      {authModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1a211e]/45 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#e4dfd5] bg-[#fcfbf8] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1f5e5b]/10 text-[#1f5e5b]">
                  <KeyRound className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#1a211e]">
                    {isAuthenticated ? "Switch SaaS Workspace & Persona" : "Sign In to AeroIntent"}
                  </h3>
                  <p className="text-xs text-[#5c6660]">
                    Multi-tenant RBAC session context
                  </p>
                </div>
              </div>
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(false)}
                  className="rounded-lg p-1 text-[#5c6660] hover:bg-[#f0ece3]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                signIn(draftName, draftEmail, draftRole, draftTenant);
              }}
              className="mt-5 space-y-3.5 text-xs"
            >
              <div>
                <label className="mb-1 block font-medium text-[#5c6660]">Full Name</label>
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  required
                  className="w-full rounded-lg border border-[#dfd9ce] bg-[#f7f4ed] px-3 py-2 text-[#1a211e] focus:border-[#1f5e5b] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium text-[#5c6660]">Work Email</label>
                <input
                  type="email"
                  value={draftEmail}
                  onChange={(e) => setDraftEmail(e.target.value)}
                  required
                  className="w-full rounded-lg border border-[#dfd9ce] bg-[#f7f4ed] px-3 py-2 text-[#1a211e] focus:border-[#1f5e5b] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1 font-medium text-[#5c6660]">
                  <Building2 className="h-3.5 w-3.5 text-[#1f5e5b]" />
                  Airline Tenant Workspace
                </label>
                <select
                  value={draftTenant}
                  onChange={(e) => setDraftTenant(e.target.value)}
                  className="w-full rounded-lg border border-[#dfd9ce] bg-[#f7f4ed] px-3 py-2 text-[#1a211e] focus:border-[#1f5e5b] focus:outline-none"
                >
                  {TENANT_OPTIONS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label} ({t.id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1 font-medium text-[#5c6660]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#1f5e5b]" />
                  RBAC Persona Role
                </label>
                <select
                  value={draftRole}
                  onChange={(e) => setDraftRole(e.target.value as WorkspaceRole)}
                  className="w-full rounded-lg border border-[#dfd9ce] bg-[#f7f4ed] px-3 py-2 text-[#1a211e] focus:border-[#1f5e5b] focus:outline-none"
                >
                  {ROLE_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between pt-2">
                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={signOut}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5d2cf] bg-[#fbeceb] px-3 py-2 font-semibold text-[#b44c43] hover:bg-[#f6dcd9]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                ) : (
                  <Link
                    href="/login"
                    onClick={() => setAuthModalOpen(false)}
                    className="text-[11px] font-medium text-[#1f5e5b] underline"
                  >
                    Open Full Sign-In Page
                  </Link>
                )}

                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1f5e5b] px-4 py-2 font-semibold text-[#fcfbf8] hover:bg-[#184b48]"
                >
                  {isAuthenticated ? <Check className="h-3.5 w-3.5" /> : <LogIn className="h-3.5 w-3.5" />}
                  {isAuthenticated ? "Apply Workspace" : "Enter Workspace"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used within a WorkspaceProvider");
  }
  return ctx;
}
