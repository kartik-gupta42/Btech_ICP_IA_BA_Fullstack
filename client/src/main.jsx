import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  NavLink,
  Navigate,
  Route,
  Routes,
  useNavigate,
} from "react-router-dom";
import axios from "axios";
import toast, { Toaster } from "react-hot-toast";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  CalendarDays,
  ChevronRight,
  Clock,
  Computer,
  Lock,
  LogOut,
  Menu,
  Plus,
  Settings,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import "./styles.css";
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1",
});
api.interceptors.request.use((c) => {
  const t = localStorage.getItem("focus_token");
  if (t) c.headers.Authorization = `Bearer ${t}`;
  return c;
});
const unwrap = (p) => p.data.data;
const Auth = createContext();
const useAuth = () => useContext(Auth);
const Agent = createContext();
const useAgent = () => useContext(Agent);
function AgentProvider({ children }) {
  const [agent, setAgent] = useState({ state: "DISCONNECTED", paired: false });
  useEffect(() => {
    let ws;
    try {
      ws = new WebSocket(
        import.meta.env.VITE_AGENT_URL || "ws://127.0.0.1:4545",
      );
      ws.onopen = () => ws.send(JSON.stringify({ type: "getState" }));
      ws.onmessage = (e) => {
        const x = JSON.parse(e.data);
        if (x.type !== "error") setAgent(x);
      };
      ws.onclose = () => setAgent({ state: "DISCONNECTED", paired: false });
    } catch {}
    return () => ws?.close();
  }, []);
  return <Agent.Provider value={agent}>{children}</Agent.Provider>;
}
function AuthProvider({ children }) {
  const [user, setUser] = useState(() =>
    JSON.parse(localStorage.getItem("focus_user") || "null"),
  );
  const login = (data) => {
    localStorage.setItem("focus_token", data.token);
    localStorage.setItem("focus_user", JSON.stringify(data.user));
    setUser(data.user);
  };
  const logout = () => {
    localStorage.clear();
    setUser(null);
  };
  return (
    <Auth.Provider value={{ user, login, logout }}>{children}</Auth.Provider>
  );
}
const nav = [
  ["/dashboard", "Dashboard", Activity],
  ["/focus", "Focus", Clock],
  ["/devices", "Devices", Computer],
  ["/allowlist", "Allow-list", Lock],
  ["/schedules", "Schedules", CalendarDays],
  ["/insights", "Insights", Activity],
  ["/settings", "Settings", Settings],
];
function Shell({ children }) {
  const { user, logout } = useAuth();
  const a = useAgent();
  const [open, setOpen] = useState(false);
  return (
    <div className="shell">
      <aside className={open ? "open" : ""}>
        <div className="brand">
          <span>◉</span> Focus Mode
        </div>
        <nav>
          {nav.map(([to, label, Icon]) => (
            <NavLink onClick={() => setOpen(false)} to={to} key={to}>
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
          {user?.role === "ADMIN" && (
            <NavLink to="/admin">
              <ShieldCheck size={18} />
              Admin
            </NavLink>
          )}
        </nav>
        <button
          className="user"
          onClick={() => {
            logout();
            toast.success("Signed out");
          }}
        >
          <UserRound /> {user?.name}
          <LogOut size={16} />
        </button>
      </aside>
      <main>
        <header>
          <button className="icon mobile" onClick={() => setOpen(!open)}>
            <Menu />
          </button>
          <div
            className={
              "status " +
              (a.state === "FOCUSING"
                ? "focusing"
                : a.state === "DISCONNECTED"
                  ? "offline"
                  : "")
            }
          >
            <i />{" "}
            {a.state === "FOCUSING"
              ? "Focus mode on"
              : a.state === "DISCONNECTED"
                ? "Agent disconnected"
                : "Agent connected"}
          </div>
          <span className="grow" />
          <span className="muted">Hello, {user?.name}</span>
        </header>
        {children}
      </main>
    </div>
  );
}
function Card({ title, children, className = "" }) {
  return (
    <section className={"card " + className}>
      {title && <h3>{title}</h3>}
      {children}
    </section>
  );
}
const mins = (m) => `${Math.floor(m / 60)}h ${m % 60}m`;
function Dashboard() {
  const [insights, setInsights] = useState(null),
    [sessions, setSessions] = useState([]);
  useEffect(() => {
    api
      .get("/insights")
      .then(unwrap)
      .then(setInsights)
      .catch(() => {});
    api
      .get("/sessions?limit=5")
      .then(unwrap)
      .then((x) => setSessions(x.items))
      .catch(() => {});
  }, []);
  return (
    <>
      <div className="hero">
        <div>
          <p className="eyebrow">YOUR QUIET SPACE</p>
          <h1>
            Make room for
            <br />
            <em>deep work.</em>
          </h1>
          <p>
            Start a session and let your paired companion gently clear the
            noise.
          </p>
          <NavLink className="primary" to="/focus">
            Start Focus <ChevronRight size={18} />
          </NavLink>
        </div>
        <div className="orb">
          <Clock size={65} />
          <b>{mins(insights?.totalMinutes || 0)}</b>
          <small>focus this week</small>
        </div>
      </div>
      <div className="grid three">
        <Metric
          label="Today’s focus"
          value={mins(insights?.daily?.at(-1)?.minutes || 0)}
        />
        <Metric
          label="Current streak"
          value={`${insights?.streak || 0} days`}
        />
        <Metric
          label="Completion rate"
          value={`${insights?.completionRate || 0}%`}
        />
      </div>
      <div className="grid two">
        <Card title="Recent sessions">
          <div className="list">
            {sessions.length ? (
              sessions.map((s) => (
                <div key={s._id}>
                  <span>
                    <b>{s.plannedMinutes} minute focus</b>
                    <small>{new Date(s.startedAt).toLocaleString()}</small>
                  </span>
                  <span className={"pill " + s.status.toLowerCase()}>
                    {s.status}
                  </span>
                </div>
              ))
            ) : (
              <Empty text="Your completed sessions will appear here." />
            )}
          </div>
        </Card>
        <Card title="How it works">
          <ol className="steps">
            <li>Run the visible Focus Mode Agent</li>
            <li>Pair it with a six-digit code</li>
            <li>Choose duration and confirm</li>
          </ol>
          <NavLink to="/devices" className="textlink">
            Pair a device →
          </NavLink>
        </Card>
      </div>
    </>
  );
}
function Metric({ label, value }) {
  return (
    <Card className="metric">
      <small>{label}</small>
      <strong>{value}</strong>
    </Card>
  );
}
function Focus() {
  const a = useAgent(),
    { user } = useAuth(),
    [duration, setDuration] = useState(user?.defaultDurationMin || 50),
    [confirm, setConfirm] = useState(false),
    [session, setSession] = useState(null),
    [left, setLeft] = useState(0),
    socketRef = useRef(null);
  useEffect(() => {
    if (!session) return;
    const id = setInterval(
      () =>
        setLeft(Math.max(0, Math.ceil((session.endsAt - Date.now()) / 1000))),
      1000,
    );
    return () => clearInterval(id);
  }, [session]);
  useEffect(() => () => socketRef.current?.close(), []);
  const start = async () => {
    if (a.state === "DISCONNECTED")
      return toast.error("Start the local Focus Mode Agent first.");
    try {
      const devices = await api.get("/devices").then(unwrap);
      const device = devices.find((d) => d.agentId === a.agentId) || devices[0];
      if (!device) return toast.error("Pair a device first.");
      const allow = await api.get("/allowlist").then(unwrap);
      const ws = new WebSocket(
        import.meta.env.VITE_AGENT_URL || "ws://127.0.0.1:4545",
      );
      let persisted = null,
        started = false;
      socketRef.current = ws;
      ws.onopen = () =>
        ws.send(
          JSON.stringify({
            type: "enterFocus",
            durationMin: duration,
            allowList: [...allow.protectedApps, ...allow.userApps],
          }),
        );
      ws.onmessage = async (event) => {
        const message = JSON.parse(event.data);
        if (message.type === "focusStarted" && !started) {
          started = true;
          try {
            const s = await api
              .post("/sessions", {
                deviceId: device._id,
                durationMin: duration,
                startedAt: new Date(message.at || Date.now()),
              })
              .then(unwrap);
            persisted = s;
            setSession({ ...s, endsAt: message.endsAt });
            toast.success("Focus mode is on");
          } catch (e) {
            ws.send(JSON.stringify({ type: "exitFocus" }));
            toast.error(
              e.response?.data?.error?.message || "Could not record session",
            );
          }
        }
        if (message.type === "focusEnded") {
          if (persisted) {
            const status =
              message.reason === "completed" ? "COMPLETED" : "CANCELLED";
            await api
              .patch("/sessions/" + persisted._id, { status })
              .catch(() => {});
            setSession(null);
            toast.success(
              status === "COMPLETED"
                ? "Focus session completed"
                : "Normal use restored",
            );
          }
          ws.close();
          socketRef.current = null;
        }
        if (message.type === "error") {
          toast.error(message.message);
          ws.close();
          socketRef.current = null;
        }
      };
      ws.onerror = () => {
        toast.error("Lost connection to the local agent");
        socketRef.current = null;
      };
    } catch {
      toast.error("Could not start focus");
    }
  };
  const end = () => {
    const ws = socketRef.current;
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "exitFocus" }));
      toast("Ending focus and restoring windows…");
    } else
      toast.error(
        "The focus connection is unavailable; use the agent emergency exit.",
      );
  };
  if (session || a.state === "FOCUSING")
    return (
      <div className="focus-screen">
        <p className="eyebrow">FOCUS MODE IS ON</p>
        <div className="countdown">
          {String(Math.floor(left / 60)).padStart(2, "0")}:
          {String(left % 60).padStart(2, "0")}
        </div>
        <p>Your browser and allow-listed apps remain available.</p>
        <button className="danger" onClick={end}>
          End focus and restore normal use
        </button>
      </div>
    );
  return (
    <>
      <h1>Start a focus session</h1>
      <p className="muted">
        A visible agent on this computer will minimize unprotected Windows
        applications. You can end it here or from the agent at any time.
      </p>
      <Card title="Choose a duration">
        <div className="duration">
          {[25, 50, 60].map((x) => (
            <button
              className={duration === x ? "selected" : ""}
              key={x}
              onClick={() => setDuration(x)}
            >
              {x} min
            </button>
          ))}
          <input
            aria-label="Custom minutes"
            type="number"
            min="1"
            max="480"
            value={duration}
            onChange={(e) => setDuration(+e.target.value)}
          />
        </div>
        <button className="primary button" onClick={() => setConfirm(true)}>
          Review & Start Focus
        </button>
      </Card>
      {confirm && (
        <div className="modal">
          <Card title="Confirm focus mode">
            <p>
              The agent will minimize other visible Windows applications. Your
              browser, Focus Mode Agent, system-critical software and your
              allow-list will stay available.
            </p>
            <p>
              You can stop at any time from this page or the agent tray menu.
            </p>
            <div className="actions">
              <button onClick={() => setConfirm(false)}>Cancel</button>
              <button
                className="primary button"
                onClick={() => {
                  setConfirm(false);
                  start();
                }}
              >
                I understand — Start
              </button>
            </div>
          </Card>
        </div>
      )}
    </>
  );
}
function Devices() {
  const [list, setList] = useState([]),
    [code, setCode] = useState(""),
    [name, setName] = useState("My Windows PC");
  const a = useAgent();
  const load = () =>
    api
      .get("/devices")
      .then(unwrap)
      .then(setList)
      .catch(() => {});
  useEffect(load, []);
  const pair = async (e) => {
    e.preventDefault();
    try {
      const agentId = await new Promise((resolve, reject) => {
        const ws = new WebSocket(
          import.meta.env.VITE_AGENT_URL || "ws://127.0.0.1:4545",
        );
        const timeout = setTimeout(() => {
          ws.close();
          reject(new Error("The local agent did not confirm pairing"));
        }, 4000);
        ws.onopen = () => ws.send(JSON.stringify({ type: "pair", code }));
        ws.onmessage = (event) => {
          const message = JSON.parse(event.data);
          if (message.type === "paired") {
            clearTimeout(timeout);
            ws.close();
            resolve(message.agentId);
          } else if (message.type === "error") {
            clearTimeout(timeout);
            ws.close();
            reject(new Error(message.message));
          }
        };
        ws.onerror = () => {
          clearTimeout(timeout);
          reject(new Error("Could not reach the local agent"));
        };
      });
      if (!agentId)
        throw new Error("The local agent did not provide its device identity");
      await api.post("/devices/pair", { code, agentId, name, os: "windows" });
      toast.success("Device paired");
      load();
    } catch (x) {
      toast.error(x.response?.data?.error?.message || "Pairing failed");
    }
  };
  return (
    <>
      <h1>Devices</h1>
      <div className="grid two">
        <Card title="Pair this agent">
          <p className="muted">
            The code is displayed by the visible local agent.
          </p>
          <form onSubmit={pair}>
            <input
              value={code}
              placeholder="Six-digit code"
              maxLength="6"
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            />
            <input value={name} onChange={(e) => setName(e.target.value)} />
            <button className="primary button">Pair device</button>
          </form>
          <small>Agent status: {a.state}</small>
        </Card>
        <Card title="Paired devices">
          <div className="list">
            {list.length ? (
              list.map((d) => (
                <div key={d._id}>
                  <span>
                    <b>{d.name}</b>
                    <small>
                      {d.os} · {d.status}
                    </small>
                  </span>
                  <button
                    onClick={async () => {
                      await api.delete("/devices/" + d._id);
                      load();
                    }}
                  >
                    Unpair
                  </button>
                </div>
              ))
            ) : (
              <Empty text="No paired devices yet." />
            )}
          </div>
        </Card>
      </div>
    </>
  );
}
function Allowlist() {
  const [data, setData] = useState(null),
    [input, setInput] = useState("");
  const load = () => api.get("/allowlist").then(unwrap).then(setData);
  useEffect(() => {
    load();
  }, []);
  const save = async (apps) => {
    await api.put("/allowlist", { userApps: apps });
    load();
    toast.success("Allow-list updated");
  };
  return (
    <>
      <h1>Allow-list</h1>
      <p className="muted">
        Protected entries cannot be removed, so focus mode never touches
        essential software.
      </p>
      <Card title="Always protected">
        <div className="chips">
          {data?.protectedApps?.map((x) => (
            <span key={x} className="locked">
              <Lock size={13} />
              {x}
            </span>
          ))}
        </div>
      </Card>
      <Card title="Your allowed apps">
        <div className="chips">
          {data?.userApps?.map((x) => (
            <span key={x}>
              {x}
              <button
                onClick={() => save(data.userApps.filter((a) => a !== x))}
              >
                <X size={14} />
              </button>
            </span>
          ))}
        </div>
        <div className="inline">
          <input
            value={input}
            placeholder="e.g. Visual Studio Code"
            onChange={(e) => setInput(e.target.value)}
          />
          <button
            className="primary button"
            onClick={() => {
              if (input.trim()) save([...data.userApps, input.trim()]);
              setInput("");
            }}
          >
            <Plus />
            Add app
          </button>
        </div>
      </Card>
    </>
  );
}
function Schedules() {
  const [list, setList] = useState([]),
    [time, setTime] = useState("09:00"),
    [duration, setDuration] = useState(60);
  const load = () => api.get("/schedules").then(unwrap).then(setList);
  useEffect(() => {
    load();
  }, []);
  const add = async () => {
    await api.post("/schedules", {
      days: [1, 2, 3, 4, 5],
      startTime: time,
      durationMin: +duration,
      enabled: true,
    });
    load();
    toast.success("Weekday schedule added");
  };
  return (
    <>
      <h1>Schedules</h1>
      <Card title="New weekday focus window">
        <div className="inline">
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
          />
          <input
            type="number"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
          />
          <button className="primary button" onClick={add}>
            Add schedule
          </button>
        </div>
        <small>
          Schedules start only when the paired agent is running; otherwise the
          run is safely missed.
        </small>
      </Card>
      <Card title="Your schedules">
        <div className="list">
          {list.length ? (
            list.map((s) => (
              <div key={s._id}>
                <span>
                  <b>Weekdays at {s.startTime}</b>
                  <small>
                    {s.durationMin} minutes ·{" "}
                    {s.enabled ? "Enabled" : "Disabled"}
                  </small>
                </span>
                <button
                  onClick={async () => {
                    await api.patch("/schedules/" + s._id, {
                      enabled: !s.enabled,
                    });
                    load();
                  }}
                >
                  {s.enabled ? "Disable" : "Enable"}
                </button>
              </div>
            ))
          ) : (
            <Empty text="No schedules yet." />
          )}
        </div>
      </Card>
    </>
  );
}
function Insights() {
  const [data, setData] = useState(null);
  useEffect(() => {
    api
      .get("/insights")
      .then(unwrap)
      .then(setData)
      .catch(() => {});
  }, []);
  return (
    <>
      <h1>Insights</h1>
      <div className="grid three">
        <Metric label="All-time focus" value={mins(data?.totalMinutes || 0)} />
        <Metric label="Current streak" value={`${data?.streak || 0} days`} />
        <Metric label="Completed" value={`${data?.completionRate || 0}%`} />
      </div>
      <Card title="Your last seven days">
        <div className="chart">
          <ResponsiveContainer>
            <AreaChart data={data?.daily || []}>
              <defs>
                <linearGradient id="g">
                  <stop stopColor="#4f46e5" stopOpacity=".5" />
                  <stop offset="1" stopColor="#4f46e5" stopOpacity="0" />
                </linearGradient>
              </defs>
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Area dataKey="minutes" stroke="#4f46e5" fill="url(#g)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </>
  );
}
function SettingsPage() {
  const { user, login } = useAuth(),
    [name, setName] = useState(user?.name || ""),
    [duration, setDuration] = useState(user?.defaultDurationMin || 50),
    [currentPassword, setCurrentPassword] = useState(""),
    [newPassword, setNewPassword] = useState("");
  const save = async () => {
    try {
      const updated = await api
        .patch("/auth/me", { name, defaultDurationMin: +duration })
        .then(unwrap);
      login({
        token: localStorage.getItem("focus_token"),
        user: {
          id: updated._id,
          name: updated.name,
          email: updated.email,
          role: updated.role,
          defaultDurationMin: updated.defaultDurationMin,
        },
      });
      toast.success("Settings saved");
    } catch (e) {
      toast.error(
        e.response?.data?.error?.message || "Could not save settings",
      );
    }
  };
  const changePassword = async () => {
    try {
      await api.patch("/auth/password", { currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      toast.success("Password updated");
    } catch (e) {
      toast.error(
        e.response?.data?.error?.message || "Could not update password",
      );
    }
  };
  return (
    <>
      <h1>Settings</h1>
      <Card title="Profile">
        <div className="form">
          <label>
            Name
            <input
              value={name}
              minLength="2"
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            Email
            <input value={user?.email || ""} disabled />
          </label>
          <label>
            Default focus duration
            <input
              type="number"
              min="1"
              max="480"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            />
          </label>
          <button className="primary button" onClick={save}>
            Save settings
          </button>
        </div>
      </Card>
      <Card title="Change password">
        <div className="form">
          <label>
            Current password
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </label>
          <label>
            New password
            <input
              type="password"
              minLength="8"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </label>
          <button className="primary button" onClick={changePassword}>
            Update password
          </button>
        </div>
      </Card>
      <Card title="Safety controls">
        <p>
          To remove all device access, unpair every device. Active focus can
          always be ended from the companion agent.
        </p>
        <NavLink to="/devices" className="textlink">
          Manage devices →
        </NavLink>
      </Card>
    </>
  );
}
function Admin() {
  const [users, setUsers] = useState([]),
    [metrics, setMetrics] = useState(null),
    [presets, setPresets] = useState([]),
    [name, setName] = useState(""),
    [apps, setApps] = useState("");
  const load = () =>
    Promise.all([
      api.get("/admin/users").then(unwrap),
      api.get("/admin/insights").then(unwrap),
      api.get("/admin/presets").then(unwrap),
    ])
      .then(([u, m, p]) => {
        setUsers(u);
        setMetrics(m);
        setPresets(p);
      })
      .catch(() => toast.error("Admin access required"));
  useEffect(() => {
    load();
  }, []);
  const preset = async () => {
    try {
      await api.post("/admin/presets", {
        name,
        apps: apps
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean),
      });
      setName("");
      setApps("");
      toast.success("Preset published");
      load();
    } catch (e) {
      toast.error(
        e.response?.data?.error?.message || "Could not publish preset",
      );
    }
  };
  const toggle = async (u) => {
    try {
      await api.patch("/admin/users/" + u._id, { isActive: !u.isActive });
      load();
    } catch (e) {
      toast.error(e.response?.data?.error?.message || "Could not update user");
    }
  };
  return (
    <>
      <h1>Admin dashboard</h1>
      <div className="grid three">
        <Metric label="Registered users" value={metrics?.users || 0} />
        <Metric label="Active users" value={metrics?.activeUsers || 0} />
        <Metric
          label="Platform focus"
          value={mins(metrics?.totalFocusMinutes || 0)}
        />
      </div>
      <Card title="Users">
        <div className="list">
          {users.map((u) => (
            <div key={u._id}>
              <span>
                <b>{u.name}</b>
                <small>
                  {u.email} · {u.isActive ? "Active" : "Deactivated"}
                </small>
              </span>
              <span>
                <span className="pill">{u.role}</span>
                <button onClick={() => toggle(u)}>
                  {u.isActive ? "Deactivate" : "Activate"}
                </button>
              </span>
            </div>
          ))}
        </div>
      </Card>
      <Card title="Publish an allow-list preset">
        <div className="inline">
          <input
            value={name}
            placeholder="Preset name"
            onChange={(e) => setName(e.target.value)}
          />
          <input
            value={apps}
            placeholder="Apps, comma-separated"
            onChange={(e) => setApps(e.target.value)}
          />
          <button className="primary button" onClick={preset}>
            Publish
          </button>
        </div>
        <div className="list">
          {presets.map((p) => (
            <div key={p._id}>
              <span>
                <b>{p.name}</b>
                <small>{p.apps.join(", ") || "No apps"}</small>
              </span>
              <button
                onClick={async () => {
                  await api.delete("/admin/presets/" + p._id);
                  load();
                }}
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
function Empty({ text }) {
  return <p className="empty">{text}</p>;
}
function AuthPage({ mode }) {
  const { login } = useAuth(),
    nav = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" }),
    [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const data = await api
        .post("/auth/" + (mode === "signup" ? "register" : "login"), form)
        .then(unwrap);
      login(data);
      toast.success(
        mode === "signup" ? "Welcome to Focus Mode" : "Welcome back",
      );
      nav("/dashboard");
    } catch (x) {
      toast.error(x.response?.data?.error?.message || "Could not continue");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="auth">
      <div className="auth-panel">
        <div className="brand">
          <span>◉</span> Focus Mode
        </div>
        <h1>{mode === "signup" ? "Create your calm space" : "Welcome back"}</h1>
        <p>Focus with intent, and keep control of your machine.</p>
        <form onSubmit={submit}>
          {mode === "signup" && (
            <label>
              Name
              <input
                required
                minLength="2"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>
          )}
          <label>
            Email
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </label>
          <label>
            Password
            <input
              type="password"
              required
              minLength="8"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </label>
          <button disabled={busy} className="primary button">
            {busy
              ? "Please wait…"
              : mode === "signup"
                ? "Create account"
                : "Sign in"}
          </button>
        </form>
        <NavLink
          className="textlink"
          to={mode === "signup" ? "/login" : "/signup"}
        >
          {mode === "signup"
            ? "Already have an account? Sign in"
            : "New here? Create an account"}
        </NavLink>
      </div>
    </div>
  );
}
function Landing() {
  return (
    <div className="landing">
      <header>
        <div className="brand">
          <span>◉</span> Focus Mode
        </div>
        <div>
          <NavLink to="/login">Sign in</NavLink>
          <NavLink className="primary" to="/signup">
            Get started
          </NavLink>
        </div>
      </header>
      <section className="landing-hero">
        <p className="eyebrow">A SAFER WAY TO FOCUS</p>
        <h1>
          Let distractions
          <br />
          <em>step aside.</em>
        </h1>
        <p>
          Focus Mode combines a calm web dashboard with a visible local
          companion that you control.
        </p>
        <NavLink className="primary" to="/signup">
          Start focusing <ChevronRight size={18} />
        </NavLink>
      </section>
      <section className="grid three">
        <Card title="1. Pair">
          <p>Run the agent and enter its single-use six-digit code.</p>
        </Card>
        <Card title="2. Confirm">
          <p>See exactly what stays open before a session begins.</p>
        </Card>
        <Card title="3. Focus">
          <p>End from the dashboard or agent whenever you choose.</p>
        </Card>
      </section>
      <p className="consent">
        <ShieldCheck /> Your machine is never remotely controlled. The local
        agent is visible, paired by you, and restores normal use when a session
        ends.
      </p>
    </div>
  );
}
function Protected({ children }) {
  return useAuth().user ? (
    <Shell>{children}</Shell>
  ) : (
    <Navigate to="/login" replace />
  );
}
function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/signup" element={<AuthPage mode="signup" />} />
      <Route
        path="/dashboard"
        element={
          <Protected>
            <Dashboard />
          </Protected>
        }
      />
      <Route
        path="/focus"
        element={
          <Protected>
            <Focus />
          </Protected>
        }
      />
      <Route
        path="/devices"
        element={
          <Protected>
            <Devices />
          </Protected>
        }
      />
      <Route
        path="/allowlist"
        element={
          <Protected>
            <Allowlist />
          </Protected>
        }
      />
      <Route
        path="/schedules"
        element={
          <Protected>
            <Schedules />
          </Protected>
        }
      />
      <Route
        path="/insights"
        element={
          <Protected>
            <Insights />
          </Protected>
        }
      />
      <Route
        path="/settings"
        element={
          <Protected>
            <SettingsPage />
          </Protected>
        }
      />
      <Route
        path="/admin"
        element={
          <Protected>
            <Admin />
          </Protected>
        }
      />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}
createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <AuthProvider>
      <AgentProvider>
        <App />
        <Toaster position="top-right" />
      </AgentProvider>
    </AuthProvider>
  </BrowserRouter>,
);
