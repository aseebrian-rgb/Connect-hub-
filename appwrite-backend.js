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
    if (file.size > 2 * 1024 * 1024) throw new Error("Profile pictures must be 2 MB or smaller.");
    const user = await account.get();
    // Preserve an existing profile photo if a replacement upload fails.
    // This stable-ID storage design cannot atomically replace file bytes with
    // the client SDK. Ask for explicit removal before uploading a new image.
    const fileId = user.$id;
    try {
      await storage.getFile({ bucketId: STORAGE_BUCKET_ID, fileId });
      throw new Error("A profile picture already exists. Remove the current picture first, then upload the replacement. Your existing picture has been kept.");
    } catch (error) {
      if (Number(error?.code) !== 404) throw error;
    }

    let uploaded;
    try {
      uploaded = await storage.createFile({
        bucketId: STORAGE_BUCKET_ID,
        fileId: ID.custom(fileId),
        file,
        permissions: [
          Permission.read(Role.users()),
          Permission.update(Role.user(user.$id)),
          Permission.delete(Role.user(user.$id))
        ]
      });
    } catch (error) {
      const message = error?.message || "Unknown Appwrite Storage error.";
      if (/permission.*create|create.*permission|not authorized|unauthorized/i.test(message)) {
        throw new Error(
          "Appwrite denied file creation. The Storage bucket must grant All users → Create " +
          "and File security must be enabled. File-level permissions cannot replace the " +
          "bucket-level Create permission. Original error: " + message
        );
      }
      throw error;
    }
    // Retire the legacy random-ID photo only after the new stable-ID upload succeeds.
    const legacyFileId = user.prefs?.profilePhotoFileId;
    if (legacyFileId && legacyFileId !== uploaded.$id) {
      try { await storage.deleteFile({ bucketId: STORAGE_BUCKET_ID, fileId: legacyFileId }); }
      catch (error) { if (Number(error?.code) !== 404) console.warn("Legacy profile photo cleanup skipped:", error?.message || error); }
      try {
        await account.updatePrefs({
          prefs: Object.fromEntries(Object.entries(user.prefs || {}).filter(([key]) => key !== "profilePhotoFileId"))
        });
      } catch (error) {
        console.warn("Legacy profile photo preference cleanup skipped:", error?.message || error);
      }
    }
    const url = storage.getFileView({ bucketId: STORAGE_BUCKET_ID, fileId: uploaded.$id }).toString();
    return { fileId: uploaded.$id, url };
  },

  async getProfilePhoto(userId) {
    const currentUser = await account.get();
    const id = userId || currentUser.$id;
    if (!id) return "";
    try {
      await storage.getFile({ bucketId: STORAGE_BUCKET_ID, fileId: id });
      return storage.getFileView({ bucketId: STORAGE_BUCKET_ID, fileId: id }).toString();
    } catch (error) {
      if (Number(error?.code) !== 404) throw error;
      // Older releases stored a random file ID in the signed-in user's prefs.
      // Keep that image visible until the user uploads a new stable-ID photo.
      const legacyFileId = id === currentUser.$id ? currentUser.prefs?.profilePhotoFileId : "";
      if (!legacyFileId) return "";
      try {
        await storage.getFile({ bucketId: STORAGE_BUCKET_ID, fileId: legacyFileId });
        return storage.getFileView({ bucketId: STORAGE_BUCKET_ID, fileId: legacyFileId }).toString();
      } catch (legacyError) {
        if (Number(legacyError?.code) === 404) return "";
        throw legacyError;
      }
    }
  },

  async removeProfilePhoto() {
    const user = await account.get();
    const fileIds = [...new Set([user.$id, user.prefs?.profilePhotoFileId].filter(Boolean))];
    for (const fileId of fileIds) {
      try { await storage.deleteFile({ bucketId: STORAGE_BUCKET_ID, fileId }); }
      catch (error) { if (Number(error?.code) !== 404) throw error; }
    }
    if (user.prefs?.profilePhotoFileId) {
      await account.updatePrefs({
        prefs: Object.fromEntries(Object.entries(user.prefs || {}).filter(([key]) => key !== "profilePhotoFileId"))
      });
    }
    return true;
  },

  async logout() { return account.deleteSession({ sessionId: "current" }); },

  async checkConnection() {
    try {
      const user = await account.get();
      try {
        // A one-row read verifies that the configured database and Lectures
        // table are reachable for this signed-in user without exposing records.
        await tablesDB.listRows({
          databaseId: DATABASE_ID,
          tableId: CONNECTHUB_TABLES.lectures,
          queries: [Query.limit(1)]
        });
        return {
          connected: true,
          authenticated: true,
          databaseVerified: true,
          databaseId: DATABASE_ID,
          userId: user.$id,
          message: "Appwrite account and database read test succeeded."
        };
      } catch (databaseError) {
        return {
          connected: true,
          authenticated: true,
          databaseVerified: false,
          databaseId: DATABASE_ID,
          userId: user.$id,
          message: "Signed in, but database read test failed: " + (databaseError?.message || "check table ID and read permissions.")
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

  async list(tableName, queries = [Query.orderDesc("$createdAt"), Query.limit(100)]) {
    const table = await resolveTable(tableName);
    const result = await tablesDB.listRows({ databaseId: DATABASE_ID, tableId: table.id, queries });
    return result.rows || [];
  },

  async create(tableName, rowData) {
    // Never attempt a cloud write from a guest session, even if a table was
    // accidentally configured with permissive create permissions.
    const user = await account.get();
    const table = await resolveTable(tableName);
    let input = rowData;
    if (tableName === "lectures") {
      // Match the exact, case-sensitive Appwrite column IDs in the existing
      // Lectures table: Lecture_id, Lecturer_id and meetingLink.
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
      // The Appwrite table uses course_id, not the form's course field.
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
