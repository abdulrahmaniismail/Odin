import Dexie, { type Table } from "dexie";

export type Task = { id?: number; title: string; due: string; done: number; createdAt: number };
export type Note = { id?: number; title: string; body: string; updatedAt: number };
export type Entry = { id?: number; habit: string; value: number; date: string };

class OdinDB extends Dexie {
  tasks!: Table<Task, number>;
  notes!: Table<Note, number>;
  entries!: Table<Entry, number>;
  constructor() {
    super("odin");
    this.version(1).stores({
      tasks: "++id,done,due",
      notes: "++id,updatedAt",
      entries: "++id,habit,date",
    });
  }
}

export const db = new OdinDB();

export const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD, local time

export async function exportAll() {
  return JSON.stringify({
    app: "odin",
    version: 1,
    tasks: await db.tasks.toArray(),
    notes: await db.notes.toArray(),
    entries: await db.entries.toArray(),
  });
}

export async function importAll(json: string) {
  const d = JSON.parse(json);
  if (d.app !== "odin") throw new Error("Not an Odin backup file");
  await db.transaction("rw", db.tasks, db.notes, db.entries, async () => {
    await Promise.all([db.tasks.clear(), db.notes.clear(), db.entries.clear()]);
    await db.tasks.bulkAdd(d.tasks ?? []);
    await db.notes.bulkAdd(d.notes ?? []);
    await db.entries.bulkAdd(d.entries ?? []);
  });
}
