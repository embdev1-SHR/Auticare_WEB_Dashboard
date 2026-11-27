import { useSelector } from "react-redux";
import { selectRole, selectRoleBasedModules } from "../../store/slice/auth.slice";

// Who may see / do what on a patient's clinical tabs.
//  - canView: therapists (incl. teachers on therapist logins) AND center /
//    client / super admins — the center sees the whole record.
//  - canEdit: only therapist logins run screenings, sessions, plans, etc.
//    The API enforces the same split; this just hides buttons that would 403.
export default function useClinicalAccess() {
  const role = useSelector(selectRole);
  const modules = useSelector(selectRoleBasedModules) || [];
  const hasTherapistModule = modules.some((m) => m.ModuleName === "TherapistPatientSection");
  const isAdmin = ["SuperAdmin", "ClientAdmin", "Center"].includes(role);
  return {
    role,
    canView: hasTherapistModule || isAdmin,
    canEdit: role === "Therapist" || (hasTherapistModule && !isAdmin),
  };
}
