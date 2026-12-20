"use client";
import { useState, useEffect } from "react";
import {
  Landmark,
  LayoutDashboard,
  Users,
  Wallet,
  ArrowLeftRight,
  ChartNoAxesCombined,
  CalendarDays,
  Bell,
  Menu,
  X,
  UserPlus,
  CreditCard,
  ChevronRight,
  ChevronDown,
  ArrowRight,
  Search,
  Download,
  Eye,
  EyeOff,
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { createRoot } from "react-dom/client";
type Props = {
  people: { id: number; name: string; email: string; created: Date }[];
  ac: {
    id: number;
    owner: number;
    type: string;
    balance: number;
    created: Date;
  }[];
  rows: {
    id: number;
    account: number;
    kind: string;
    amount: number;
    created: Date;
  }[];
  now: number;
};
const root = createRoot(document.getElementById("root")!);
async function refresh() {
  const res = await fetch("/api/dashboard");
  if (!res.ok) throw Error("Load failed");
  const data: Props = JSON.parse(await res.text(), (key, value) =>
    key === "created" ? new Date(value) : value,
  );
  root.render(<Dashboard {...data} />);
}
async function save(mode: number, form: FormData) {
  const path = ["", "customers", "accounts", "transactions"][mode];
  const body = {
    ...Object.fromEntries(form),
    id: Number(form.get("id")),
    amount: Number(form.get("amount")),
  };
  const res = await fetch("/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok)
    return await res.json().catch(() => "Unable to save. Check your details.");
  try {
    await refresh();
  } catch {
    location.reload();
  }
  return "";
}
refresh().catch(() =>
  root.render(
    <p className="empty">
      Unable to load branch data. <a href="/">Reload</a>
    </p>,
  ),
);
const pages = ["Dashboard", "Customers", "Accounts", "Transactions", "Reports"];
const action = ["", "Add customer", "Open account", "Record transaction"];
const icons = [
  LayoutDashboard,
  Users,
  CreditCard,
  ArrowLeftRight,
  ChartNoAxesCombined,
];
const money = (v: number) =>
  "₹" + (v / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const date = (v: Date, full = false) =>
  v.toLocaleDateString("en-IN", {
    timeZone: "UTC",
    day: "numeric",
    month: full ? "long" : "short",
    ...(full ? { weekday: "short", year: "numeric" } : {}),
  });
const num = (id: number) => "#" + (10482000 + id);
const day = (v: number) => Math.floor(v / 86400000);
function Spark({ i }: { i: number }) {
  const d = [
    "",
    "M0 38 Q8 34 14 25 T28 23 T43 19 T58 15 T74 12 L85 2",
    "M0 36 Q7 37 15 26 T29 25 T43 21 T56 16 T70 14 L85 3",
    "M0 36 L12 29 Q19 24 24 28 T38 22 T50 18 T65 15 T75 10 L85 3",
  ][i];
  return (
    <svg className={"spark c" + i} viewBox="0 0 86 48">
      <defs>
        <linearGradient id={"s" + i} x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".24" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={d + "V48H0Z"} fill={`url(#s${i})`} />
      <path d={d} stroke="currentColor" strokeWidth="2.2" fill="none" />
    </svg>
  );
}
export default function Dashboard({ people, ac, rows, now }: Props) {
  const [page, P] = useState(0),
    [mode, M] = useState(0),
    [days, D] = useState(7),
    [query, Q] = useState(""),
    [offset, O] = useState(0),
    [error, E] = useState(""),
    [busy, B] = useState(false),
    [mobile, T] = useState(false),
    [hide, H] = useState(false),
    [alerts, A] = useState(false),
    [seen, S] = useState(false),
    [toast, F] = useState("");
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        M(0);
        T(false);
        A(false);
      }
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, []);
  function go(i: number) {
    P(i);
    T(false);
    Q("");
    O(0);
    A(false);
    window.scrollTo(0, 0);
  }
  function open(i: number) {
    M(i);
    E("");
    A(false);
  }
  const names = new Map(people.map((p) => [p.id, p.name])),
    owners = new Map(ac.map((a) => [a.id, names.get(a.owner)!]));
  const data = Array.from({ length: days }, (_, i) => ({
    label: date(new Date(now - (days - i - 1) * 86400000)),
    Deposits: 0,
    Withdrawals: 0,
  }));
  rows.forEach((r) => {
    const point = data[days - 1 - day(now) + day(+r.created)];
    if (point)
      point[r.kind === "Deposit" ? "Deposits" : "Withdrawals"] +=
        r.amount / 100;
  });
  const chart = (
    <article className="panel chart">
      <div className="top">
        <h2>Transaction overview</h2>
        <label className="range">
          <select
            aria-label="Chart range"
            value={days}
            onChange={(e) => D(+e.target.value)}
          >
            {[7, 14, 30].map((n) => (
              <option key={n} value={n}>
                Last {n} days
              </option>
            ))}
          </select>
          <ChevronDown size={14} />
        </label>
      </div>
      <div className="legend">
        <span />
        Deposits
        <span />
        Withdrawals
      </div>
      <div className="plot">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ left: 0, right: 16, top: 12, bottom: 0 }}
          >
            <defs>
              <linearGradient id="green" x2="0" y2="1">
                <stop stopColor="#22af85" stopOpacity={0.23} />
                <stop offset="100%" stopColor="#22af85" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid
              vertical={false}
              stroke="#e2eae8"
              strokeDasharray="4 4"
            />
            <XAxis
              axisLine={false}
              tickLine={false}
              dataKey="label"
              tickMargin={10}
              minTickGap={14}
              padding={{ left: 10, right: 10 }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              width={56}
              tickMargin={11}
              tickFormatter={(v) =>
                "₹" +
                (v >= 100000
                  ? v / 100000 + "L"
                  : v >= 1000
                    ? v / 1000 + "k"
                    : v)
              }
            />
            <Tooltip
              formatter={(v) => money(Number(v) * 100)}
              contentStyle={{ borderRadius: 12, fontSize: 12 }}
            />
            <Area
              type="natural"
              dataKey="Deposits"
              stroke="#008561"
              fill="url(#green)"
              strokeWidth={3}
              isAnimationActive={false}
            />
            <Area
              type="natural"
              dataKey="Withdrawals"
              stroke="#f1a145"
              strokeWidth={2.5}
              fill="transparent"
              strokeDasharray="6 5"
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </article>
  );
  const records =
    page === 1
      ? people.map((p) => [p.name, p.email, "#" + p.id, date(p.created, true)])
      : page === 2
        ? ac.map((a) => [
            names.get(a.owner)!,
            num(a.id),
            a.type,
            money(a.balance),
          ])
        : rows.map((r) => [
            owners.get(r.account)!,
            num(r.account),
            r.kind,
            date(r.created, true),
            money(r.amount),
          ]);
  const filtered = records.filter(
    (r) => !query || r.join(" ").toLowerCase().includes(query.toLowerCase()),
  );
  const table = (
    <article className="panel table">
      <div className="top">
        <h2>
          {page
            ? pages[page] + " (" + filtered.length.toLocaleString("en-IN") + ")"
            : "Recent transactions"}
        </h2>
        {!page ? (
          <button className="link" onClick={() => go(3)}>
            View all <ArrowRight size={16} />
          </button>
        ) : (
          <label className="search">
            <Search size={16} />
            <input
              placeholder="Search records"
              value={query}
              onChange={(e) => {
                Q(e.target.value);
                O(0);
              }}
            />
          </label>
        )}
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {(page === 1
                ? ["Customer", "Email", "Customer ID", "Joined"]
                : page === 2
                  ? ["Customer", "Account number", "Type", "Balance"]
                  : ["Customer", "Account number", "Type", "Date", "Amount"]
              ).map((t) => (
                <th key={t}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered
              .slice(offset, offset + (page ? 12 : 5))
              .map(([name, no, type, d, amt], i) => (
                <tr key={i}>
                  <td>
                    <div className="person">
                      <b className={"avatar c" + [2, 3, 1, 4, 2][i % 5]}>
                        {name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .slice(0, 2)
                          .toUpperCase()}
                      </b>
                      {name}
                    </div>
                  </td>
                  <td>{no}</td>
                  <td>
                    {amt ? (
                      <span
                        className={
                          "pill " + (type === "Deposit" ? "in" : "out")
                        }
                      >
                        {type === "Deposit" ? (
                          <ArrowDownLeft size={14} />
                        ) : (
                          <ArrowUpRight size={14} />
                        )}
                        {type}
                      </span>
                    ) : (
                      type
                    )}
                  </td>
                  <td>{d}</td>
                  {amt && <td>{amt}</td>}
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      {!filtered.length && <p className="empty">No matching records</p>}
      {!!page && (
        <div className="pager">
          <button disabled={!offset} onClick={() => O(offset - 12)}>
            Previous
          </button>
          {Math.floor(offset / 12) + 1}
          <button
            disabled={offset + 12 >= filtered.length}
            onClick={() => O(offset + 12)}
          >
            Next
          </button>
        </div>
      )}
    </article>
  );
  return (
    <>
      {mobile && <div className="shade" onClick={() => T(false)} />}
      <aside className={mobile ? "show" : ""}>
        <div className="brand">
          <b>
            <Landmark size={25} />
          </b>
          BankDesk
        </div>
        <small>BANK OPERATIONS</small>
        <nav>
          {icons.map((Icon, i) => (
            <button
              key={i}
              className={page === i ? "active" : ""}
              onClick={() => go(i)}
            >
              <Icon size={19} />
              {pages[i]}
            </button>
          ))}
        </nav>
        <div className="branch">
          <Building2 size={18} /> Main Branch
        </div>
        <div className="profile">
          <b className="avatar">BA</b>
          <div>
            Bank Admin<p>Branch administrator</p>
          </div>
        </div>
      </aside>
      <main>
        <header>
          <button className="hamb" onClick={() => T(true)} aria-label="Menu">
            <Menu />
          </button>
          <div>
            <h1>{pages[page]}</h1>
            <p>
              {
                [
                  "Here’s the current activity in your branch.",
                  "Manage your branch’s customer records.",
                  "View savings and current accounts.",
                  "Review deposits and withdrawals.",
                  "Compare branch deposits and withdrawals.",
                ][page]
              }
            </p>
          </div>
          <div className="today">
            <CalendarDays size={17} />
            {date(new Date(now), true)}
          </div>
          <button
            className="bell"
            aria-label="Notifications"
            onClick={() => {
              A(!alerts);
              S(true);
            }}
          >
            <Bell size={20} />
            {!seen && <i />}
          </button>
          {alerts && (
            <div className="alerts panel">
              <h2>Latest activity</h2>
              {rows.slice(0, 3).map((r) => (
                <p key={r.id}>
                  {owners.get(r.account)} · {r.kind} {money(r.amount)}
                </p>
              ))}
              <button className="link" onClick={() => go(3)}>
                All transactions →
              </button>
            </div>
          )}
        </header>
        {!page ? (
          <>
            <section className="cards">
              {[Wallet, Users, CreditCard, ArrowLeftRight].map((Icon, i) => (
                <article className={"panel stat c" + i} key={i}>
                  {!i && (
                    <svg
                      className="waves"
                      viewBox="0 0 300 150"
                      preserveAspectRatio="none"
                    >
                      {Array.from({ length: 29 }, (_, n) => (
                        <path
                          key={n}
                          d={`M 30 ${185 + n} C 155 ${63 + n * 5} 200 ${213 - n * 5} 322 ${22 + n * 3}`}
                          stroke="#a6ecc5"
                          opacity=".32"
                          fill="none"
                          strokeWidth=".8"
                        />
                      ))}
                    </svg>
                  )}
                  <div className="statlabel">
                    <b className="tile">
                      <Icon size={19} />
                    </b>
                    {
                      [
                        "Total balance",
                        "Total customers",
                        "Active accounts",
                        "Transactions",
                      ][i]
                    }
                    {!i && (
                      <button
                        aria-label="Toggle balance"
                        onClick={() => H(!hide)}
                      >
                        {hide ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    )}
                  </div>
                  <strong>
                    {[
                      hide
                        ? "₹ •••••••"
                        : money(ac.reduce((s, a) => s + a.balance, 0)),
                      people.length,
                      ac.length,
                      rows.length,
                    ][i].toLocaleString("en-IN")}
                  </strong>
                  <p>
                    {
                      [
                        "Across all accounts",
                        "Customer records",
                        "Savings & current",
                        "Total recorded",
                      ][i]
                    }
                  </p>
                  {!!i && <Spark i={i} />}
                </article>
              ))}
            </section>
            <section className="middle">
              {chart}
              <article className="panel quick">
                <h2>Quick actions</h2>
                {[UserPlus, CreditCard, ArrowLeftRight].map((Icon, i) => (
                  <button key={i} onClick={() => open(i + 1)}>
                    <b className={"tile c" + [2, 1, 3][i]}>
                      <Icon size={19} />
                    </b>
                    {action[i + 1]}
                    <ChevronRight size={17} />
                  </button>
                ))}
              </article>
            </section>
            {table}
          </>
        ) : page === 4 ? (
          <>
            {chart}
            <a
              className="primary"
              download="branch-report.csv"
              href={
                "data:text/csv;charset=utf-8," +
                encodeURIComponent(
                  "Date,Deposits (INR),Withdrawals (INR)\n" +
                    data.map((r) => Object.values(r).join(",")).join("\n"),
                )
              }
            >
              <Download size={16} />
              Download report
            </a>
          </>
        ) : (
          <>
            <button className="primary" onClick={() => open(page)}>
              + {action[page]}
            </button>
            {table}
          </>
        )}
      </main>
      {toast && <div className="toast">{toast}</div>}
      {!!mode && (
        <div className="overlay" onClick={() => !busy && M(0)}>
          <form
            className="panel"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              B(true);
              try {
                const msg = await save(mode, new FormData(e.currentTarget));
                if (msg) E(msg);
                else {
                  M(0);
                  O(0);
                  Q("");
                  F(
                    [
                      "",
                      "Customer added",
                      "Account opened",
                      "Transaction recorded",
                    ][mode],
                  );
                  setTimeout(() => F(""), 3000);
                }
              } catch {
                E("Unable to connect. Please retry.");
              } finally {
                B(false);
              }
            }}
          >
            <div className="top">
              <h2>{action[mode]}</h2>
              <button type="button" aria-label="Close" onClick={() => M(0)}>
                <X size={20} />
              </button>
            </div>
            {mode === 1 ? (
              <>
                <label>
                  Full name
                  <input autoFocus required name="name" maxLength={80} />
                </label>
                <label>
                  Email address
                  <input required type="email" name="email" />
                </label>
              </>
            ) : (
              <>
                <label>
                  {mode === 2 ? "Customer" : "Account"}
                  <select name="id" required defaultValue="">
                    <option value="" disabled>
                      Select {mode === 2 ? "customer" : "account"}
                    </option>
                    {mode === 2
                      ? people.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} · {p.email}
                          </option>
                        ))
                      : ac.map((a) => (
                          <option key={a.id} value={a.id}>
                            {owners.get(a.id)} · {num(a.id)} ·{" "}
                            {money(a.balance)}
                          </option>
                        ))}
                  </select>
                </label>
                <label>
                  Type
                  <select name="type">
                    {(mode === 2
                      ? ["Savings", "Current"]
                      : ["Deposit", "Withdrawal"]
                    ).map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
                {mode === 3 && (
                  <label>
                    Amount (₹)
                    <input
                      required
                      type="number"
                      min="0.01"
                      step="0.01"
                      name="amount"
                    />
                  </label>
                )}
              </>
            )}
            {error && <p role="alert">{error}</p>}
            <button className="primary" disabled={busy}>
              {busy ? "Saving…" : action[mode]}
            </button>
          </form>
        </div>
      )}
    </>
  );
}

