import { Client, Account, TablesDB, ID, Query } from "https://cdn.jsdelivr.net/npm/appwrite@29.5.0/+esm";

const ENDPOINT = "https://fra.cloud.appwrite.io/v1";
const PROJECT_ID = "6b05a6e5002eaec84fb3";
const DATABASE_ID = "6b05a6e5002eaec84fb3";

// IDs supplied from the ConnectHub Appwrite console.
export const CONNECTHUB_TABLES = Object.freeze({
  users: "6b1450e5000f3f50c5cd",
  lectures: "6b145bc1003ce5fc619e",
  lecturerSessions: "6b1550a7001cae3b73cd",
  lectureAttendance: "6b1555ad002ee79d89ae",
  examinations: "6b15489000390729d534",
  exams: "6b15489000390729d534",
  examQuestions: "6b154b86003917945fe7",
  enrollments: "6b1546970014fb2a97ef",
  discussionReplies: "6b154ff3002a0bc7b3d0",
  discussions: "6b154eb20023c1edd89d",
  courses: "6b14563100003f09a6ad",
  academicCalendar: "6b15612a003555296e31",
  attendance: "6b1465840022bd93265c",
  assignments: "6b145e2a0030c5dbe220",
  announcements: "6b155fbe002be2965d74"
});

const client = new Client().setEndpoint(ENDPOINT).setProject(PROJECT_ID);
const account = new Account(client);
const tablesDB = new TablesDB(client);

export const ConnectHubBackend = {
  endpoint: ENDPOINT,
  projectId: PROJECT_ID,
  databaseId: DATABASE_ID,
  tableIds: CONNECTHUB_TABLES,

  async register({ name, email, password }) {
    const user = await account.create({ userId: ID.unique(), email, password, name });
    await account.createEmailPasswordSession({ email, password });
    return user;
  },

  async login({ email, password }) {
    await account.createEmailPasswordSession({ email, password });
    return account.get();
  },

  async currentUser() {
    return account.get();
  },

  async logout() {
    return account.deleteSession({ sessionId: "current" });
  },

  // Confirms that the browser can reach this Appwrite database and read its table list.
  async checkConnection() {
    const result = await tablesDB.listRows({
      databaseId: DATABASE_ID,
      tableId: CONNECTHUB_TABLES.users,
      queries: [Query.limit(1)]
    });
    return {
      connected: true,
      databaseId: DATABASE_ID,
      checkedTable: CONNECTHUB_TABLES.users,
      totalTables: Object.keys(CONNECTHUB_TABLES).length,
      sampleRows: (result.rows || []).length
    };
  },

  async list(tableName, queries = [Query.orderDesc("$createdAt"), Query.limit(100)]) {
    const tableId = CONNECTHUB_TABLES[tableName];
    if (!tableId) throw new Error("No Appwrite table ID has been configured for: " + tableName);
    const result = await tablesDB.listRows({ databaseId: DATABASE_ID, tableId, queries });
    return result.rows || [];
  },

  // Accepts a row object whose property names exactly match the Appwrite table columns.
  async create(tableName, rowData) {
    const tableId = CONNECTHUB_TABLES[tableName];
    if (!tableId) throw new Error("No Appwrite table ID has been configured for: " + tableName);
    if (!rowData || typeof rowData !== "object" || Array.isArray(rowData)) {
      throw new Error("Row data must be an object keyed by the exact Appwrite column names.");
    }
    return tablesDB.createRow({
      databaseId: DATABASE_ID,
      tableId,
      rowId: ID.unique(),
      data: rowData
    });
  }
};

window.ConnectHubBackend = ConnectHubBackend;
window.dispatchEvent(new CustomEvent("connecthub-backend-ready"));
ConnectHubBackend.checkConnection()
  .then(status => window.dispatchEvent(new CustomEvent("connecthub-backend-status", { detail: status })))
  .catch(error => window.dispatchEvent(new CustomEvent("connecthub-backend-status", {
    detail: { connected: false, message: error.message || "Appwrite connection failed." }
  })));
