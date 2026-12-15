"use client";
import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, today, exportAll, importAll } from "@/lib/db";

const TABS = ["Today", "Tasks", "Notes", "Tracker", "Backup"] as const;
type Tab = (typeof TABS)[number];

export default function Home() {
  const [tab, setTab] = useState<Tab>("Today");
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return (
    <main>
      <h1>ODIN</h1>
      <nav>
        {TABS.map((t) => (
          <button key={t} className={t === tab ? "on" : ""} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </nav>
      {tab === "Today" && <Today />}
      {tab === "Tasks" && <Tasks />}
      {tab === "Notes" && <Notes />}
      {tab === "Tracker" && <Tracker />}
      {tab === "Backup" && <Backup />}
    </main>
  );
}

function TaskRow({ id, title, due, done }: { id?: number; title: string; due: string; done: number }) {
  return (
    <div className={"item" + (done ? " done" : "")}>
      <input
        type="checkbox"
        checked={!!done}
        onChange={() => db.tasks.update(id!, { done: done ? 0 : 1 })}
      />
      <span>
        {title} {due && <small className="dim">· {due}</small>}
      </span>
      <button onClick={() => db.tasks.delete(id!)}>✕</button>
    </div>
  );
}

function Today() {
  const tasks = useLiveQuery(() => db.tasks.where("done").equals(0).toArray()) ?? [];
  const t = today();
  const due = tasks.filter((x) => x.due && x.due <= t).sort((a, b) => a.due.localeCompare(b.due));
  return (
    <>
      <p className="dim">{new Date().toDateString()}</p>
      <h2>Due today or overdue ({due.length})</h2>
      {due.length === 0 && <p className="dim">Nothing due. Nice.</p>}
      {due.map((x) => (
        <TaskRow key={x.id} {...x} />
      ))}
      <h2>Open tasks: {tasks.length}</h2>
    </>
  );
}

function Tasks() {
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const tasks = useLiveQuery(() => db.tasks.toArray()) ?? [];
  const sorted = [...tasks].sort(
    (a, b) => a.done - b.done || (a.due || "9999").localeCompare(b.due || "9999")
  );
  async function add() {
    if (!title.trim()) return;
    await db.tasks.add({ title: title.trim(), due, done: 0, createdAt: Date.now() });
    setTitle("");
    setDue("");
  }
  return (
    <>
      <div className="row">
        <input placeholder="New task" value={title} onChange={(e) => setTitle(e.target.value)} />
        <input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
        <button className="primary" onClick={add}>Add</button>
      </div>
      {sorted.map((x) => (
        <TaskRow key={x.id} {...x} />
      ))}
    </>
  );
}

function Notes() {
  const notes = useLiveQuery(() => db.notes.orderBy("updatedAt").reverse().toArray()) ?? [];
  return (
    <>
      <div className="row">
        <button
          className="primary"
          onClick={() => db.notes.add({ title: "Untitled", body: "", updatedAt: Date.now() })}
        >
          New note
        </button>
      </div>
      {notes.map((n) => (
        <div key={n.id} style={{ marginBottom: 16 }}>
          <input
            style={{ width: "100%", marginBottom: 6 }}
            defaultValue={n.title}
            onBlur={(e) => db.notes.update(n.id!, { title: e.target.value, updatedAt: Date.now() })}
          />
          <textarea
            defaultValue={n.body}
            onBlur={(e) => db.notes.update(n.id!, { body: e.target.value, updatedAt: Date.now() })}
          />
          <button onClick={() => db.notes.delete(n.id!)}>Delete</button>
        </div>
      ))}
    </>
  );
}

function Tracker() {
  const [habit, setHabit] = useState("");
  const [value, setValue] = useState("");
  const entries = useLiveQuery(() => db.entries.orderBy("date").reverse().toArray()) ?? [];
  const totals: Record<string, number> = {};
  const weekAgo = new Date(Date.now() - 7 * 86400000).toLocaleDateString("en-CA");
  entries.filter((e) => e.date >= weekAgo).forEach((e) => {
    totals[e.habit] = (totals[e.habit] ?? 0) + e.value;
  });
  async function add() {
    const v = parseFloat(value);
    if (!habit.trim() || isNaN(v)) return;
    await db.entries.add({ habit: habit.trim(), value: v, date: today() });
    setValue("");
  }
  return (
    <>
      <div className="row">
        <input placeholder="Habit (e.g. Gym, Drawing)" value={habit} onChange={(e) => setHabit(e.target.value)} />
        <input type="number" placeholder="Amount" value={value} onChange={(e) => setValue(e.target.value)} />
        <button className="primary" onClick={add}>Log</button>
      </div>
      <h2>Last 7 days</h2>
      {Object.keys(totals).length === 0 && <p className="dim">No entries yet.</p>}
      {Object.entries(totals).map(([h, v]) => (
        <div className="item" key={h}>
          <span>{h}</span>
          <b>{v}</b>
        </div>
      ))}
      <h2>History</h2>
      {entries.slice(0, 30).map((e) => (
        <div className="item" key={e.id}>
          <span>
            {e.habit}: {e.value} <small className="dim">· {e.date}</small>
          </span>
          <button onClick={() => db.entries.delete(e.id!)}>✕</button>
        </div>
      ))}
    </>
  );
}

function Backup() {
  const [msg, setMsg] = useState("");
  async function download() {
    const blob = new Blob([await exportAll()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `odin-backup-${today()}.json`;
    a.click();
  }
  async function upload(file?: File) {
    if (!file) return;
    try {
      await importAll(await file.text());
      setMsg("Backup restored.");
    } catch (err) {
      setMsg("Failed: " + (err as Error).message);
    }
  }
  return (
    <>
      <p className="dim">
        Your data lives on this device only. Export a backup, then import it on your other device.
        Importing replaces what is currently here.
      </p>
      <div className="row">
        <button className="primary" onClick={download}>Export backup</button>
      </div>
      <input type="file" accept="application/json" onChange={(e) => upload(e.target.files?.[0])} />
      {msg && <p>{msg}</p>}
    </>
  );
}
