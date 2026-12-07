import { Client, Account, TablesDB, ID, Query } from "https://cdn.jsdelivr.net/npm/appwrite@29.5.0/+esm";

const ENDPOINT = "https://fra.cloud.appwrite.io/v1";
const PROJECT_ID = "6b05a6e5002eaec84fb3";
const DATABASE_ID = "6b05a6e5002eaec84fb3";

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

const TABLE_ALIASES = {
  users: ["users", "user"],
  lectures: ["lectures", "lecture", "livelectures"],
  lecturerSessions: ["lecturersessions", "lecturesessions", "sessions"],
  lectureAttendance: ["lectureattendance", "sessionattendance"],
  examinations: ["examinations", "examination", "exams", "exam"],
  exams: ["examinations", "examination", "exams", "exam"],
  examQuestions: ["examquestions", "questions"],
  enrollments: ["enrollments", "enrollment", "courseenrollments"],
  discussionReplies: ["discussionreplies", "replies"],
  discussions: ["discussions", "discussion"],
  courses: ["courses", "course", "units"],
  academicCalendar: ["academiccalendar", "timetable", "timetables", "schedule", "schedules"],
  timetable: ["timetable", "timetables", "academiccalendar", "schedule", "schedules"],
  attendance: ["attendance", "attendancerecords"],
  assignments: ["assignments", "assignment"],
  announcements: ["announcements", "announcement", "notifications"],
  notifications: ["notifications", "notification", "announcements"],
  materials: ["learningmaterials", "materials", "resources", "coursematerials"],
  learningMaterials: ["learningmaterials", "materials", "resources", "coursematerials"],
  submissions: ["submissions", "assignmentsubmissions", "assignment_submissions"],
  messages: ["messages", "chats"],
  support: ["support", "supportrequests", "helprequests"],
  profiles: ["profiles", "userprofiles"]
};

const FIELD_ALIASES = {
  title: ["title", "name", "topic", "subject", "lecturetitle", "assignmenttitle", "examtitle"],
  course: ["course", "coursecode", "unit", "unitcode", "courseid"],
  date: ["date", "lecturedate", "eventdate", "examdate", "duedate"],
  time: ["time", "starttime", "lecturetime"],
  day: ["day", "weekday"],
  start: ["start", "starttime", "from"],
  end: ["end", "endtime", "to"],
  venue: ["venue", "location", "room", "lectureroom"],
  due: ["due", "duedate", "deadline"],
  url: ["url", "link", "fileurl", "resourceurl"],
  text: ["text", "body", "content", "description", "response"],
  q: ["question", "text", "body", "title"],
  type: ["type", "questiontype"],
  options: ["options", "choices"],
  to: ["recipient", "to", "email"],
  student: ["student", "studentid", "registrationnumber", "registrationno"],
  status: ["status", "attendance", "state"],
  name: ["name", "fullname", "displayname"],
  email: ["email", "emailaddress"],
  university: ["university", "institution", "universityname"],
  code: ["code", "coursecode", "unitcode"],
  username: ["username", "handle"],
  bio: ["bio", "about"],
  message: ["message", "body", "description"],
  author: ["author", "createdby", "user"],
  dateCreated: ["createdat", "datecreated", "submittedat"],
  role: ["role", "accounttype", "usertype", "userrole"],
  identifier: ["identifier", "registrationnumber", "registrationno", "staffid", "studentid"],
  file: ["file", "filename", "attachment", "filepath"],
  feedback: ["feedback", "comments", "lecturerfeedback"],
  recipient: ["recipient", "to", "email"]
};

const client = new Client().setEndpoint(ENDPOINT).setProject(PROJECT_ID);
const account = new Account(client);
const tablesDB = new TablesDB(client);
const normalize = value => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
let discoveredTables = null;

async function getTables() {
  if (!discoveredTables) {
    const result = await tablesDB.listTables({ databaseId: DATABASE_ID, queries: [Query.limit(100)] });
    discoveredTables = result.tables || [];
  }
  return discoveredTables;
}

async function resolveTable(tableName) {
  // Browser sessions should not need permission to enumerate database tables.
  // Use the explicitly configured table IDs first; only attempt discovery for
  // features whose table ID has not yet been configured.
  const knownId = CONNECTHUB_TABLES[tableName];
  if (knownId) return { id: knownId, name: tableName };

  const aliases = TABLE_ALIASES[tableName] || [normalize(tableName)];
  try {
    const tables = await getTables();
    const found = tables.find(table => aliases.includes(normalize(table.name)) || aliases.includes(normalize(table.$id)));
    if (found) return { id: found.$id, name: found.name || tableName };
  } catch (error) {
    throw new Error("Appwrite table lookup failed for " + tableName + ": " + (error.message || String(error)));
  }
  throw new Error("No configured Appwrite table ID exists for " + tableName + ". Add its exact table ID to CONNECTHUB_TABLES.");
}

async function getSchema(tableId) {
  const table = await tablesDB.getTable({ databaseId: DATABASE_ID, tableId });
  return table.columns || [];
}

function adaptRow(input, columns, user) {
  const output = {};
  const source = { ...input, email: input.email || user?.email, name: input.name || user?.name, userId: user?.$id, user_id: user?.$id, ownerId: user?.$id, createdBy: user?.$id, created_by: user?.$id };
  const normalizedSource = new Map(Object.entries(source).map(([key, value]) => [normalize(key), value]));
  for (const column of columns) {
    const key = normalize(column.key);
    let value;
    if (normalizedSource.has(key)) value = normalizedSource.get(key);
    else {
      const alias = Object.entries(FIELD_ALIASES).find(([, names]) => names.includes(key));
      if (alias) {
        for (const candidate of [alias[0], ...alias[1]]) {
          if (normalizedSource.has(normalize(candidate))) { value = normalizedSource.get(normalize(candidate)); break; }
        }
      }
    }
    if (value === undefined || value === null || value === "") {
      if (!column.required) continue;
      if (column.default !== undefined && column.default !== null) continue;
      if (column.type === "string" || column.type === "email" || column.type === "url" || column.type === "enum") {
        value = column.type === "enum" && column.elements?.length ? column.elements[0] : "";
      } else if (column.type === "integer" || column.type === "float") value = 0;
      else if (column.type === "boolean") value = false;
      else if (column.type === "datetime") value = new Date().toISOString();
      else continue;
    }
    if (column.array && !Array.isArray(value)) value = [value];
    output[column.key] = value;
  }
  return output;
}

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
  async currentUser() { return account.get(); },
  async logout() { return account.deleteSession({ sessionId: "current" }); },

  async checkConnection() {
    const user = await account.get();
    const result = await tablesDB.listRows({
      databaseId: DATABASE_ID,
      tableId: CONNECTHUB_TABLES.users,
      queries: [Query.limit(1)]
    });
    return {
      connected: true,
      databaseId: DATABASE_ID,
      checkedTable: CONNECTHUB_TABLES.users,
      signedInAs: user.email,
      sampleRows: (result.rows || []).length
    };
  },

  async list(tableName, queries = [Query.orderDesc("$createdAt"), Query.limit(100)]) {
    const table = await resolveTable(tableName);
    const result = await tablesDB.listRows({ databaseId: DATABASE_ID, tableId: table.id, queries });
    return result.rows || [];
  },

  async create(tableName, rowData) {
    if (!rowData || typeof rowData !== "object" || Array.isArray(rowData)) {
      throw new Error("Row data must be an object.");
    }
    const table = await resolveTable(tableName);
    const [columns, user] = await Promise.all([getSchema(table.id), account.get()]);
    const data = adaptRow(rowData, columns, user);
    if (!Object.keys(data).length) throw new Error("No matching columns were found in " + table.name + ".");
    return tablesDB.createRow({
      databaseId: DATABASE_ID,
      tableId: table.id,
      rowId: ID.unique(),
      data
    });
  },


  async listFeature(feature) {
    const map = {
      lectures: "lectures", materials: "materials", timetable: "academicCalendar",
      academicCalendar: "academicCalendar", assignments: "assignments", exams: "examinations",
      courses: "courses", attendance: "attendance", submissions: "submissions",
      questions: "examQuestions", discussions: "discussions", discussionReplies: "discussionReplies",
      notifications: "announcements", announcements: "announcements", messages: "messages",
      enrollments: "enrollments", lecturerSessions: "lecturerSessions",
      lectureAttendance: "lectureAttendance", support: "support",
      profiles: "users", verification: "users"
    };
    const tableName = map[feature];
    if (!tableName) throw new Error("Unknown ConnectHub feature: " + feature);
    const rows = await this.list(tableName);
    return rows.map(row => {
      const normalized = Object.fromEntries(Object.entries(row).map(([key, value]) => [normalize(key), value]));
      const shaped = { ...row };
      for (const [canonical, aliases] of Object.entries(FIELD_ALIASES)) {
        for (const alias of [canonical, ...aliases]) {
          const key = normalize(alias);
          if (normalized[key] !== undefined) { shaped[canonical] = normalized[key]; break; }
        }
      }
      return shaped;
    });
  },

  async saveFeature(feature, data) {
    const map = {
      lectures: "lectures", materials: "materials", timetable: "academicCalendar",
      academicCalendar: "academicCalendar", assignments: "assignments", exams: "examinations",
      courses: "courses", attendance: "attendance", submissions: "submissions",
      questions: "examQuestions", discussions: "discussions", discussionReplies: "discussionReplies",
      notifications: "announcements", announcements: "announcements", messages: "messages",
      enrollments: "enrollments", lecturerSessions: "lecturerSessions",
      lectureAttendance: "lectureAttendance", support: "support",
      profiles: "users", verification: "users"
    };
    const tableName = map[feature];
    if (!tableName) throw new Error("Unknown ConnectHub feature: " + feature);
    return this.create(tableName, data);
  }
};

window.ConnectHubBackend = ConnectHubBackend;
window.dispatchEvent(new CustomEvent("connecthub-backend-ready"));
ConnectHubBackend.checkConnection()
  .then(status => window.dispatchEvent(new CustomEvent("connecthub-backend-status", { detail: status })))
  .catch(error => window.dispatchEvent(new CustomEvent("connecthub-backend-status", {
    detail: { connected: false, message: error.message || "Appwrite connection failed." }
  })));
