/**
 * CLOSED VOCABULARIES
 * =============================================================================
 * Every enumerated value the database stores. Kept separate from lib/db/types.ts
 * so validation schemas, UI components, and document types all draw the allowed
 * values from one place — and so a typo in a status string is a compile error
 * rather than a record that silently never matches a query.
 *
 * These deliberately mirror the vocabularies in lib/site.ts (cohorts, attendance
 * codes, belt ranks, pathways). site.ts owns the *presentation* copy; this file
 * owns the *stored* value. They are the same strings on purpose.
 */

/* ---------------------------------- Roles --------------------------------- */

export const ROLES = ["admin", "instructor", "parent"] as const;
export type Role = (typeof ROLES)[number];

/**
 * Capability model. Checked by lib/auth/roles.ts rather than comparing role
 * strings at call sites — so adding a role later means editing this table, not
 * hunting every `role === "admin"` in the codebase.
 */
export const CAPABILITIES = [
  "records:read:all",
  "records:read:assigned",
  "records:read:own-children",
  "records:write",
  "applications:read",
  "applications:decide",
  "instructors:manage",
  "partnerships:manage",
  "users:manage",
  "financials:read",
  "audit:read",
] as const;
export type Capability = (typeof CAPABILITIES)[number];

export const ROLE_CAPABILITIES: Record<Role, readonly Capability[]> = {
  /** Head of School — full access. */
  admin: [...CAPABILITIES],
  /**
   * Instructors record progress for students in their scope. Deliberately no
   * financials, no user management, no application decisions.
   */
  instructor: ["records:read:assigned", "records:write", "applications:read"],
  /** Families see their own children's records, read-only. */
  parent: ["records:read:own-children"],
};

/* -------------------------------- Cohorts --------------------------------- */

export const COHORT_IDS = ["early", "middle", "upper", "higher-institute"] as const;
export type CohortId = (typeof COHORT_IDS)[number];

/* ------------------------------- Attendance ------------------------------- */

/** Document 6, Template A. */
export const ATTENDANCE_CODES = ["P", "A", "E", "T"] as const;
export type AttendanceCode = (typeof ATTENDANCE_CODES)[number];

/* --------------------------- Behavior assessment -------------------------- */

export const BEHAVIOR_PILLAR_IDS = [
  "self-control",
  "self-awareness",
  "strength-of-character",
] as const;
export type BehaviorPillarId = (typeof BEHAVIOR_PILLAR_IDS)[number];

/**
 * Document 6, Template C — the five-point generalization scale.
 * 1 = not yet observed … 5 = generalized across environments.
 */
export const GENERALIZATION_LEVELS = [1, 2, 3, 4, 5] as const;
export type GeneralizationLevel = (typeof GENERALIZATION_LEVELS)[number];

/* --------------------------------- Subjects -------------------------------- */

/** Document 6, Template B. */
export const SUBJECTS = [
  "Mathematics",
  "Science",
  "English Language Arts",
  "Social Studies",
  "Computer Science & Coding",
  "Leadership Development",
  "Taekwondo",
  "Clinical Mental Health Literacy",
] as const;
export type Subject = (typeof SUBJECTS)[number];

export const ASSESSMENT_METHODS = [
  "written",
  "oral",
  "applied",
  "group demonstration",
  "task analysis",
] as const;
export type AssessmentMethod = (typeof ASSESSMENT_METHODS)[number];

/* -------------------------------- Taekwondo -------------------------------- */

/** Document 6, Template D. */
export const BELT_RANKS = [
  "White Belt",
  "Yellow Belt",
  "Green Belt",
  "Blue Belt",
  "Red Belt",
  "Black Belt",
] as const;
export type BeltRank = (typeof BELT_RANKS)[number];

/* ------------------------------- Enrollment -------------------------------- */

/**
 * Application lifecycle. A public submission enters at `submitted` and is only
 * promoted into a trusted student record at `enrolled`.
 *
 * Terminal states: declined, withdrawn.
 */
export const APPLICATION_STATUSES = [
  "submitted",
  "intakeScheduled",
  "assessed",
  "accepted",
  "enrolled",
  "declined",
  "withdrawn",
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

/**
 * Which forward transitions an administrator may select from the status dropdown.
 * Enforced server-side against the STORED status, not the submitted one.
 *
 * ⚠️  NOTE `accepted` CANNOT go to `enrolled` here, and that omission is deliberate.
 *
 * `enrolled` means "a student record exists". It is a CONSEQUENCE of promotion, not a label
 * someone chooses — so only promoteApplicationAction may set it, and it does so itself.
 *
 * This was a real production trap: `accepted → enrolled` used to be selectable, an
 * administrator picked it expecting a student record to appear, no record was created
 * (only promotion does that), and because the promote form only rendered while the status
 * was `accepted`, choosing `enrolled` made the form vanish and left the application
 * permanently unable to produce a student. Removing the transition closes the trap; the
 * promote action additionally accepts a stuck `enrolled`-without-a-student record so any
 * application already in that state can still be recovered.
 */
export const APPLICATION_TRANSITIONS: Record<
  ApplicationStatus,
  readonly ApplicationStatus[]
> = {
  submitted: ["intakeScheduled", "declined", "withdrawn"],
  intakeScheduled: ["assessed", "declined", "withdrawn"],
  assessed: ["accepted", "declined", "withdrawn"],
  // No "enrolled" — use the promote action, which creates the student record.
  accepted: ["declined", "withdrawn"],
  enrolled: ["withdrawn"],
  declined: [],
  withdrawn: [],
};

/** Document 9 §9.3 — mutually exclusive, so a radio group rather than checkboxes. */
export const ESA_ELECTIONS = [
  "intendsToApply",
  "payingDirectly",
  "requestingHardship",
] as const;
export type EsaElection = (typeof ESA_ELECTIONS)[number];

/** Document 9 §9.5 — Iowa law admits no third state. */
export const IMMUNIZATION_STATUSES = ["recordsOnFile", "exemptionOnFile"] as const;
export type ImmunizationStatus = (typeof IMMUNIZATION_STATUSES)[number];

/**
 * Document 9 §9.6 — an explicit binary, never a single opt-in checkbox.
 * There is no default: the guardian must actively choose, and an absent choice is
 * treated as no consent.
 */
export const MEDIA_RELEASE_CHOICES = ["consent", "noConsent"] as const;
export type MediaReleaseChoice = (typeof MEDIA_RELEASE_CHOICES)[number];

/**
 * The eight Program Acknowledgments from Document 9 §9.4. Every one must be
 * affirmatively true to submit. Stored as keys so a later wording change does not
 * orphan historical consent records — the `consentVersion` on the application
 * says which wording the family actually saw.
 */
export const ACKNOWLEDGMENT_KEYS = [
  "masteryProgression",
  "taekwondoRequired",
  "graduationEarned",
  "attendanceCommitment",
  "behavioralFramework",
  "monthlyContribution",
  "activityConsent",
  "recordsConfidentiality",
] as const;
export type AcknowledgmentKey = (typeof ACKNOWLEDGMENT_KEYS)[number];

/*
 * The agreement's version stamp USED to live here as a single CONSENT_VERSION. Since
 * 2026-11-09 the agreement is versioned BY STATE — see IOWA_CONSENT_VERSION and
 * NATIONAL_CONSENT_VERSION in lib/enrollment/agreement-text.ts. Removed from this file so
 * no caller can stamp a signature with a version that does not match the words shown.
 */

/* ------------------------------- Students ---------------------------------- */

export const STUDENT_STATUSES = [
  "enrolled",
  "graduated",
  "withdrawn",
  "archived",
] as const;
export type StudentStatus = (typeof STUDENT_STATUSES)[number];

/**
 * Lifecycle of a student's school email address on vaschool.org.
 *
 * `pending` is the DEFAULT and the important one: the address is generated and recorded as
 * soon as a student is enrolled, but it does not exist in Office 365 until someone creates
 * the mailbox. Until then it must never be treated as deliverable — no automated mail is
 * sent to a pending address, and the admin UI shows it as not-yet-live.
 *
 * `active` is set by an administrator once the Office 365 mailbox is confirmed working.
 * `disabled` covers a departed student whose mailbox has been closed.
 */
export const SCHOOL_EMAIL_STATUSES = ["pending", "active", "disabled"] as const;
export type SchoolEmailStatus = (typeof SCHOOL_EMAIL_STATUSES)[number];

/* ------------------------------ Partnerships ------------------------------- */

export const CAREER_PATHWAY_IDS = [
  "pre-medicine",
  "technology",
  "mechanical",
  "skilled-trades",
] as const;
export type CareerPathwayId = (typeof CAREER_PATHWAY_IDS)[number];

export const PARTNERSHIP_STATUSES = [
  "draft",
  "active",
  "completed",
  "terminated",
] as const;
export type PartnershipStatus = (typeof PARTNERSHIP_STATUSES)[number];

export const COMPENSATION_TYPES = ["unpaid", "hourly", "other"] as const;
export type CompensationType = (typeof COMPENSATION_TYPES)[number];

/* -------------------------------- Inquiries -------------------------------- */

export const INQUIRY_TYPES = [
  "tour",
  "general",
  "instructor",
  "volunteer",
  "employerPartnership",
  /**
   * LEGACY — interest forms for the Homeschool+ tier, written before 2026-11-09 under
   * the tier's earlier name. The VALUE keeps that name on purpose: it is stored on every
   * existing row, so renaming it (the tier became "Homeschool+" on 2026-12-05) would
   * orphan them — only the LABEL below moved. Sign-up for that tier now happens in the
   * app (app.vaschool.org/enroll) and nothing on this site writes this type any more.
   * KEPT so existing rows still validate and render in the admin inbox — do not remove
   * it while such rows exist.
   *
   * NOT an enrollment. Nothing downstream may promote it into `students` or
   * `enrollmentApplications`.
   */
  "homeschoolAtHome",
] as const;
export type InquiryType = (typeof INQUIRY_TYPES)[number];

/**
 * Human-readable labels for the enum values.
 *
 * ⚠️  THIS EXISTS BECAUSE inquiryNotificationEmail() TYPES `type` AS `string` AND
 * RENDERS IT RAW into the subject line and heading (lib/email/templates.ts). Passing
 * the enum value straight through puts "New homeschoolAtHome enquiry" in the Head of
 * School's inbox.
 *
 * So: store the ENUM VALUE on the document, and send the LABEL in the email — including
 * in the queued `data`, so /api/email/retry re-renders a retried message identically.
 */
export const INQUIRY_TYPE_LABELS: Record<InquiryType, string> = {
  tour: "tour",
  general: "general",
  instructor: "instructor",
  volunteer: "volunteer",
  employerPartnership: "employer partnership",
  homeschoolAtHome: "Homeschool+ (formerly Homeschool at Home)",
};

export const INQUIRY_STATUSES = ["new", "contacted", "closed"] as const;
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];

/* ---------------------------------- Email ---------------------------------- */

export const EMAIL_STATUSES = ["queued", "sent", "failed"] as const;
export type EmailStatus = (typeof EMAIL_STATUSES)[number];

/* --------------------------------- Tokens ---------------------------------- */

/**
 * What an emailed token is allowed to do. The purpose is checked at redemption, so a
 * token minted for one job cannot be replayed at another endpoint.
 *
 *  - "reset"  — chose a new password from a "forgot password" request. One hour.
 *  - "setup"  — the same, for an account created FOR someone (a guardian at acceptance)
 *               who has never had a password. Seven days, because it arrives unprompted
 *               and a family may not read their mail that day.
 *  - "resume" — return to an unfinished enrollment draft. Bound to a draft, not a user.
 *
 * "reset" and "setup" deliberately share a redemption screen: both end in "pick a
 * password", and splitting them would mean two forms doing identical work with
 * identical security requirements.
 */
export const TOKEN_PURPOSES = ["reset", "setup", "resume"] as const;
export type TokenPurpose = (typeof TOKEN_PURPOSES)[number];

/* ---------------------------------- Audit ---------------------------------- */

/**
 * Audited actions. FERPA-relevant reads are audited as well as writes — knowing
 * who *looked at* a student's behavioral record matters as much as who changed it.
 */
export const AUDIT_ACTIONS = [
  "auth.login",
  "auth.loginFailed",
  "auth.logout",
  "student.read",
  "student.create",
  "student.update",
  "student.archive",
  "attendance.record",
  "mastery.record",
  "behavior.record",
  "taekwondo.record",
  "application.read",
  "application.statusChange",
  "application.promote",
  "application.countersign",
  /**
   * A status-update email was sent to the family (or queued when the send failed).
   *
   * Audited because it is an outbound communication to a family about a decision. When a
   * parent later says "nobody told us", the answer has to be a record, not a memory —
   * and because sends are idempotent, the absence of this entry is itself meaningful.
   */
  "application.notifyFamily",
  /** The enrolled-student welcome email, sent when the school mailbox went live. */
  "student.notifyWelcome",
  "document.download",
  "instructor.update",
  "partnership.update",
  "user.create",
  "user.update",
  /**
   * A user changed their own password.
   *
   * Audited because it is the event that separates "this account was used by its owner" from
   * "this account was taken over". Every existing session is revoked at the same moment, so
   * this entry is also the explanation for every other device being signed out.
   */
  "auth.passwordChanged",
  /**
   * Someone asked for a password-reset link.
   *
   * `actorId` is null — the request is unauthenticated by definition, and the address
   * typed into the form is not proof of anything. The email goes in `meta` for the same
   * reason `auth.loginFailed` records it: a burst against one address is the signal.
   *
   * NOTE that this entry is written whether or not the address matched an account. The
   * form's response cannot distinguish the two without becoming an enumeration oracle,
   * and neither can this log without becoming one for anybody who can read it.
   */
  "auth.passwordResetRequested",
  /**
   * A password was actually set from an emailed link. Here `actorId` IS known, because
   * redeeming the token is what identified them.
   *
   * The counterpart to the entry above: a request with no completion is an abandoned
   * link or a bounced email, and the pair is what tells those apart.
   */
  "auth.passwordResetCompleted",
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];
