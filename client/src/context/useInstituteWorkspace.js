import { createContext, useContext } from "react";

export const InstituteWorkspaceContext = createContext(null);

export function useInstituteWorkspace() {
  const ctx = useContext(InstituteWorkspaceContext);
  if (!ctx) {
    throw new Error("useInstituteWorkspace must be used inside <InstituteWorkspaceProvider>");
  }
  return ctx;
}
