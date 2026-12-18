CREATE TABLE enquiries (
 id TEXT PRIMARY KEY NOT NULL,
 created_at TEXT NOT NULL,
 kind TEXT NOT NULL,
 name TEXT NOT NULL,
 email TEXT NOT NULL,
 phone TEXT,
 subject TEXT NOT NULL,
 message TEXT,
 consent INTEGER NOT NULL,
 status TEXT NOT NULL DEFAULT 'New Enquiry'
);
