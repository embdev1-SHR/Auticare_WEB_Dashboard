import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useRouter } from "next/router";
import { selectPatientDetails } from "../../../store/slice/patient.slice";
import { selectRole } from "../../../store/slice/auth.slice";
import {
  getPatientSessionsService,
  getSessionDetailService,
} from "../../../services/blueroom.services";
import SessionDetailModal from "../../blueroom/session-detail-modal";
import Loader from "../../shared/loader";

const fmtElapsed = (secs) => {
  const s = Math.max(0, parseInt(secs || 0, 10));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return (h ? `${h}h ` : "") + (m ? `${m}m ` : "") + `${s % 60}s`;
};

// Blueroom (interactive wall) sessions for one patient, inside the patient
// profile — so therapists and the center don't have to hunt for the child by
// name on the Blueroom page.
const BlueroomSessions = () => {
  const router = useRouter();
  const { PatientId } = router.query;
  const patient = useSelector(selectPatientDetails);
  const role = useSelector(selectRole);
  const isAdmin = role === "SuperAdmin" || role === "ClientAdmin";
  // Admins have no implicit center; use the patient's own center.
  const centerID = isAdmin ? patient?.[0]?.CenterID : undefined;

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openSessionId, setOpenSessionId] = useState(null);

  useEffect(() => {
    if (!PatientId || (isAdmin && centerID == null)) {
      setLoading(false);
      return;
    }
    let alive = true;
    setLoading(true);
    getPatientSessionsService(PatientId, centerID)
      .then((r) => alive && setRows(r.data?.results?.data || []))
      .catch((e) => alive && setError(e?.response?.data?.errors?.message || "Could not load Blueroom sessions."))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [PatientId, centerID, isAdmin, openSessionId]);

  return (
    <>
      <div className="tab_data_header">
        <div className="tab_title">
          <h3>Blueroom Sessions</h3>
        </div>
      </div>
      {loading ? (
        <Loader />
      ) : error ? (
        <p className="text-danger small">{error}</p>
      ) : isAdmin && centerID == null ? (
        <p className="text-muted small">This patient is not linked to a center yet, so there are no Blueroom sessions.</p>
      ) : rows.length === 0 ? (
        <p className="text-muted small">
          No Blueroom sessions yet. Sessions appear here when this child plays in Individual mode on a Blueroom
          device.
        </p>
      ) : (
        <div className="table-responsive">
          <table className="table table-sm table-hover mb-0">
            <thead className="table-light">
              <tr>
                <th>Date</th>
                <th>Mode</th>
                <th>Duration</th>
                <th>Activities</th>
                <th>Touches</th>
                <th>Prompts</th>
                <th>Avg completion</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.session_id} style={{ cursor: "pointer" }} onClick={() => setOpenSessionId(s.session_id)}>
                  <td className="small">{new Date(s.login_at).toLocaleString()}</td>
                  <td>
                    <span className="badge bg-info">{s.session_mode}</span>
                  </td>
                  <td className="small">{fmtElapsed(s.duration_seconds)}</td>
                  <td className="small">{s.activity_count || 0}</td>
                  <td className="small">{s.touch_count || 0}</td>
                  <td className="small">{s.prompt_count || 0}</td>
                  <td className="small">{s.avg_completion != null ? `${s.avg_completion}%` : "—"}</td>
                  <td>
                    <span className={`badge ${s.status === "live" ? "bg-danger" : "bg-success"}`}>
                      {s.status === "live" ? "LIVE" : "Report"}
                    </span>
                  </td>
                  <td className="text-end">
                    <span className="text-primary small">Open →</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {openSessionId && (
        <SessionDetailModal
          sessionId={openSessionId}
          centerID={centerID}
          fetchDetail={getSessionDetailService}
          fetchPatientSessions={getPatientSessionsService}
          fmtElapsed={fmtElapsed}
          onClose={() => setOpenSessionId(null)}
        />
      )}
    </>
  );
};

export default BlueroomSessions;
