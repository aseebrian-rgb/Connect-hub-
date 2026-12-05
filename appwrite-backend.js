import { Client, Databases, ID, Query } from "https://cdn.jsdelivr.net/npm/appwrite@17.0.0/+esm";

const ENDPOINT = "https://fra.cloud.appwrite.io/v1";
const PROJECT_ID = "6b05a6e5002eaec84fb3";
// Database ID supplied by the project owner.
const DATABASE_ID = "6bo5a6e5OO2eaec84fb3";

const COLLECTIONS = {
  lectures: "lectures",
  materials: "learning_materials",
  timetable: "timetables",
  assignments: "assignments",
  exams: "examinations"
};

const client = new Client().setEndpoint(ENDPOINT).setProject(PROJECT_ID);
const databases = new Databases(client);

const fields = {
  lectures: ["title", "course", "date", "time"],
  materials: ["title", "course", "url"],
  timetable: ["title", "day", "start", "end", "venue"],
  assignments: ["title", "course", "due"],
  exams: ["title", "course", "date", "time"]
};

function documentData(kind, item) {
  const data = {};
  for (const field of fields[kind]) {
    const value = item[field];
    if (value !== undefined && value !== null) data[field] = String(value);
  }
  return data;
}

export const ConnectHubBackend = {
  databaseId: DATABASE_ID,
  collectionIds: COLLECTIONS,

  async list(kind) {
    const collectionId = COLLECTIONS[kind];
    if (!collectionId) throw new Error("Unknown ConnectHub record type.");
    const result = await databases.listDocuments(DATABASE_ID, collectionId, [
      Query.orderDesc("$createdAt"),
      Query.limit(100)
    ]);
    return result.documents.map(({ $id, ...doc }) => ({ id: $id, ...doc }));
  },

  async create(kind, item) {
    const collectionId = COLLECTIONS[kind];
    if (!collectionId) throw new Error("Unknown ConnectHub record type.");
    return databases.createDocument(
      DATABASE_ID,
      collectionId,
      ID.unique(),
      documentData(kind, item)
    );
  },

  async loadAll() {
    const kinds = Object.keys(COLLECTIONS);
    const results = await Promise.all(kinds.map(async kind => [kind, await this.list(kind)]));
    return Object.fromEntries(results);
  }
};

window.ConnectHubBackend = ConnectHubBackend;
window.dispatchEvent(new CustomEvent("connecthub-backend-ready"));
