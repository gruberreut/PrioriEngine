## 91. Runtime check, February 2027 (`runtime-check-2027-02`)

**Not before:** 2027-02-01

Runtimes (Node and Postgres) have no automatic update trigger, so each check is a task with a date. The policy is in § 74: Node is the current Active LTS, and Postgres takes a new major once it has had its first minor release.

- [ ] Check whether Postgres 19.1 is out (minor releases come quarterly; it's expected in February 2027). If it is, raise the upgrade to 19 with the user: local, CI and production on the same major
- [ ] Check that Node in `.nvmrc` is still the Active LTS
- [ ] Create the task for the next check, as a copy of this one with a new number and date: a month later if Postgres 19.1 isn't out yet, otherwise 2027-10, when Node 27 becomes LTS
