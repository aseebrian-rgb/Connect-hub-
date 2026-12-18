import { Client, Account, TablesDB, Storage, ID, Query, Permission, Role } from "https://cdn.jsdelivr.net/npm/appwrite@29.5.0/+esm";

const ENDPOINT = "https://fra.cloud.appwrite.io/v1";
const PROJECT_ID = "6b05a3a3001963e322ab";
const DATABASE_ID = "6b05a6e5002eaec84fb3";
// Existing secured ConnectHub Storage bucket created for platform uploads.
const STORAGE_BUCKET_ID = "6b1c4bb6003afd0c57ae";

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
  announcements: "6b155fbe002be2965d74",
  // Exact IDs still need to be copied from the existing Appwrite tables.
  learningMaterials: "6b1466940017c48c75b2",
  timetables: "6b14623300133c0bcccd",
  submissions: "6b14602e000ec70e2fb5",
  messages: "6b1469aa00364019447d",
  notifications: "6b1467d6002b24e6c81f",
  universities: "6b1453ff002b0d6d2fc0",
  examResults: "6b154d8a0033df031f9d",
  payments: "6b15575b0029e325282e",
  supportTickets: null
});

const FIELD_ALIASES = {
  title: ["title", "name", "topic", "subject", "lecturetitle", "assignmenttitle", "examtitle"],
  course: ["course", "coursecode", "unit", "unitcode", "courseid"],
  date: ["date", "lecturedate", "eventdate", "examdate", "duedate"],
  meeting_url: ["meetingLink", "meeting_url", "meetingUrl"],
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
  recipient: ["recipient", "to", "email"],
  examId: ["examid", "examinationid"],
  studentId: ["studentid", "userid"],
  score: ["score", "marks"],
  totalMarks: ["totalmarks", "maxmarks"],
  submittedAt: ["submittedat", "datecreated"],
  notificationType: ["notificationtype", "type"],
  isRead: ["isread", "read"],
  priority: ["priority", "urgency"],
  description: ["description", "details", "body"],
  updatedAt: ["updatedat", "modifiedat"],
  currency: ["currency"],
  paymentMethod: ["paymentmethod", "method"],
  transactionReference: ["transactionreference", "transactionid", "reference"],
  paymentStatus: ["paymentstatus", "status"],
  amount: ["amount", "total"]
};

const client = new Client().setEndpoint(ENDPOINT).setProject(PROJECT_ID);
const account = new Account(client);
const tablesDB = new TablesDB(client);
const storage = new Storage(client);
const normalize = value => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
async function resolveTable(tableName) {
  const knownId = CONNECTHUB_TABLES[tableName];
  if (knownId) return { id: knownId, name: tableName };
  throw new Error("Missing Appwrite table ID for " + tableName + ". Add the exact table ID to CONNECTHUB_TABLES; browser table discovery is disabled.");
}

function prepareRow(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("Row data must be an object.");
  }
  const data = {};
  for (const [key, value] of Object.entries(input)) {
    if (!key || value === undefined || value === null || value === "") continue;
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean" || Array.isArray(value)) {
      data[key] = value;
    }
  }
  if (!Object.keys(data).length) throw new Error("No valid row fields were supplied.");
  return data;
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

  async uploadProfilePhoto(file) {
    if (!(file instanceof File)) throw new Error("Choose a valid image file.");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Use a JPG, PNG or WebP image.");
    if (file.size > 10 * 1024 * 1024) throw new Error("Profile pictures must be 10 MB or smaller.");
    const user = await account.get();
    const uploaded = await storage.createFile({
      bucketId: STORAGE_BUCKET_ID,
      fileId: ID.unique(),
      file,
      permissions: [
        Permission.read(Role.users()),
        Permission.update(Role.user(user.$id)),
        Permission.delete(Role.user(user.$id))
      ]
    });
    try {
      await account.updatePrefs({
        prefs: { ...(user.prefs || {}), profilePhotoFileId: uploaded.$id }
      });
    } catch (error) {
      try { await storage.deleteFile({ bucketId: STORAGE_BUCKET_ID, fileId: uploaded.$id }); } catch {}
      throw error;
    }
    const url = storage.getFileView({ bucketId: STORAGE_BUCKET_ID, fileId: uploaded.$id }).toString();
    return { fileId: uploaded.$id, url };
  },

  async getProfilePhoto() {
    const user = await account.get();
    const fileId = user.prefs?.profilePhotoFileId;
    if (!fileId) return "";
    return storage.getFileView({ bucketId: STORAGE_BUCKET_ID, fileId }).toString();
  },

  async removeProfilePhoto() {
    const user = await account.get();
    const fileId = user.prefs?.profilePhotoFileId;
    await account.updatePrefs({
      prefs: Object.fromEntries(Object.entries(user.prefs || {}).filter(([key]) => key !== "profilePhotoFileId"))
    });
    if (fileId) {
      try { await storage.deleteFile({ bucketId: STORAGE_BUCKET_ID, fileId }); } catch (error) {
        // The preference is cleared even if a stale file could not be deleted.
      }
    }
    return true;
  },

  async logout() { return account.deleteSession({ sessionId: "current" }); },

  async checkConnection() {
    try {
      const user = await account.get();
      try {
        // Check the core academic tables without returning any student records.
        // This exposes missing table IDs and permission failures separately.
        const tableChecks = await this.checkTableAccess([
          "users", "lectures", "courses", "enrollments", "assignments",
          "examinations", "learningMaterials", "timetables", "discussions",
          "notifications"
        ]);
        const lectureCheck = tableChecks.find(item => item.table === "lectures");
        const accessibleCount = tableChecks.filter(item => item.readable).length;
        const failedTables = tableChecks.filter(item => !item.readable);
        return {
          connected: true,
          authenticated: true,
          databaseVerified: !!lectureCheck?.readable,
          databaseId: DATABASE_ID,
          userId: user.$id,
          tableChecks,
          accessibleTables: accessibleCount,
          checkedTables: tableChecks.length,
          message: failedTables.length
            ? "Appwrite sign-in succeeded. " + accessibleCount + "/" + tableChecks.length + " core tables passed read checks; inspect tableChecks for missing permissions or IDs."
            : "Appwrite account and all " + tableChecks.length + " core database read checks succeeded."
        };
      } catch (databaseError) {
        return {
          connected: true,
          authenticated: true,
          databaseVerified: false,
          databaseId: DATABASE_ID,
          userId: user.$id,
          message: "Signed in, but database diagnostics failed: " + (databaseError?.message || "check table IDs and read permissions.")
        };
      }
    } catch (error) {
      // A 401 is expected for visitors who have not signed in. It proves
      // that the Appwrite endpoint and project accepted the request.
      if (Number(error?.code) === 401 || error?.type === "user_unauthorized") {
        return {
          connected: true,
          authenticated: false,
          databaseVerified: false,
          databaseId: DATABASE_ID,
          message: "Appwrite is reachable. Sign in to verify account and database access."
        };
      }
      return {
        connected: false,
        authenticated: false,
        databaseVerified: false,
        databaseId: DATABASE_ID,
        message: error?.message || "Appwrite request failed."
      };
    }
  },

  async checkTableAccess(tableNames = Object.keys(CONNECTHUB_TABLES).filter(name => CONNECTHUB_TABLES[name])) {
    const names = [...new Set(tableNames)].filter(name => CONNECTHUB_TABLES[name]);
    return Promise.all(names.map(async tableName => {
      try {
        const table = await resolveTable(tableName);
        await tablesDB.listRows({
          databaseId: DATABASE_ID,
          tableId: table.id,
          queries: [Query.limit(1)]
        });
        return { table: tableName, tableId: table.id, readable: true, error: null };
      } catch (error) {
        return {
          table: tableName,
          tableId: CONNECTHUB_TABLES[tableName],
          readable: false,
          error: error?.message || "Table read failed."
        };
      }
    }));
  },

  // Academic cloud CRUD is deliberately fail-closed. The current tables do not
  // yet have a verified university/owner authorization model, so exposing
  // unfiltered listRows/createRow would risk cross-university data disclosure.
  // checkTableAccess() remains available for non-data-returning diagnostics.
  async list() {
    throw new Error("Academic cloud reads are disabled until university-scoped access rules are implemented and verified. Your workspace remains on this device.");
  },

  async create() {
    throw new Error("Academic cloud writes are disabled until university-scoped access rules are implemented and verified. Your workspace remains on this device.");
  },

  /* Legacy mapping reference retained for the future secured implementation:
  async _createWithLegacyMapping(tableName, rowData) {
    const table = await resolveTable(tableName);
    let input = rowData;
    if (tableName === "lectures") {
      // Match the exact, case-sensitive Appwrite column IDs in the existing
      // Lectures table: Lecture_id, Lecturer_id and meetingLink.
      const user = await account.get();
      const scheduledDate = rowData.date || "";
      const description = [rowData.description || "", scheduledDate ? "Scheduled date: " + scheduledDate : ""]
        .filter(Boolean).join(" | ");
      input = {
        ...rowData,
        // The Lectures table has a required custom `id` column in addition
        // to Appwrite's system row ID. Populate both identifiers.
        id: rowData.id || ID.unique(),
        Lecture_id: rowData.Lecture_id || rowData.lecture_id || ID.unique(),
        Lecturer_id: rowData.Lecturer_id || rowData.lecturer_id || user.$id,
        // Appwrite Lectures requires course_id; the current form supplies the course/unit code.
        course_id: rowData.course_id || rowData.courseId || rowData.course,
        ...(rowData.meeting_url || rowData.meetingUrl ? { meetingLink: rowData.meeting_url || rowData.meetingUrl } : {}),
        ...(description ? { description } : {})
      };
      // These are UI aliases, not Appwrite column IDs in this table.
      delete input.lecture_id;
      delete input.lecturer_id;
      // The live Lectures table uses the required course_id attribute, not a `course` column.
      delete input.course;
      delete input.courseId;
      delete input.meeting_url;
      delete input.meetingUrl;
      delete input.date;
      // Video quality is encoded in the Jitsi URL fragment, not an Appwrite
      // column. Sending it as a row attribute causes row_invalid_structure
      // when the Lectures table does not define video_quality.
      delete input.video_quality;
    }
    const data = prepareRow(input);
    return tablesDB.createRow({
      databaseId: DATABASE_ID,
      tableId: table.id,
      rowId: ID.unique(),
      data
    });
  },
  */

  async listFeature(feature) {
    const map = {
      lectures: "lectures", materials: "learningMaterials", learningMaterials: "learningMaterials",
      timetable: "timetables", timetables: "timetables", academicCalendar: "academicCalendar",
      assignments: "assignments", exams: "examinations", examinations: "examinations",
      examResults: "examResults", examQuestions: "examQuestions", questions: "examQuestions",
      courses: "courses", enrollments: "enrollments", attendance: "attendance",
      submissions: "submissions", discussions: "discussions", discussionReplies: "discussionReplies",
      messages: "messages", notifications: "notifications", announcements: "announcements",
      lecturerSessions: "lecturerSessions", lectureAttendance: "lectureAttendance",
      universities: "universities", payments: "payments", support: "supportTickets",
      supportTickets: "supportTickets", profiles: "users", verification: "users"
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
      // The current Lectures table stores the scheduled date in description
      // because it has no separate date column.
      if (!shaped.date && typeof shaped.description === "string") {
        const match = shaped.description.match(/Scheduled date:\s*(\d{4}-\d{2}-\d{2})/i);
        if (match) shaped.date = match[1];
      }
      return shaped;
    });
  },

  async saveFeature(feature, data) {
    const map = {
      lectures: "lectures", materials: "learningMaterials", learningMaterials: "learningMaterials",
      timetable: "timetables", timetables: "timetables", academicCalendar: "academicCalendar",
      assignments: "assignments", exams: "examinations", examinations: "examinations",
      examResults: "examResults", examQuestions: "examQuestions", questions: "examQuestions",
      courses: "courses", enrollments: "enrollments", attendance: "attendance",
      submissions: "submissions", discussions: "discussions", discussionReplies: "discussionReplies",
      messages: "messages", notifications: "notifications", announcements: "announcements",
      lecturerSessions: "lecturerSessions", lectureAttendance: "lectureAttendance",
      universities: "universities", payments: "payments", support: "supportTickets",
      supportTickets: "supportTickets", profiles: "users", verification: "users"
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
