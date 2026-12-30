import assert from "node:assert/strict";
import { initializeApp } from "firebase/app";
import {
  getFirestore,
  connectFirestoreEmulator,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  terminate,
} from "firebase/firestore";
if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8088")
  throw Error("Solo emulador local");
function client(name, uid, verified = true) {
  const db = getFirestore(initializeApp({ projectId: "demo-cumbre" }, name));
  connectFirestoreEmulator(
    db,
    "127.0.0.1",
    8088,
    uid
      ? {
          mockUserToken: {
            sub: uid,
            email_verified: verified,
            firebase: { sign_in_provider: "google.com", identities: {} },
          },
        }
      : {},
  );
  return db;
}
const a = client("a", "uno"),
  b = client("b", "dos"),
  unverified = client("unverified", "uno", false),
  guest = client("guest");
const target = (db) => doc(db, "agendas", "uno");
const data = { version: 1, payload: "{}", updated: serverTimestamp() };
try {
  await setDoc(target(a), data);
  assert.equal((await getDoc(target(a))).data().version, 1);
  for (const other of [b, guest, unverified]) {
    await assert.rejects(getDoc(target(other)), { code: "permission-denied" });
    await assert.rejects(setDoc(target(other), { ...data, version: 2 }), {
      code: "permission-denied",
    });
  }
  await assert.rejects(setDoc(target(a), data), { code: "permission-denied" });
  await assert.rejects(
    setDoc(target(a), { ...data, version: 2, extra: true }),
    { code: "permission-denied" },
  );
  await assert.rejects(
    setDoc(target(a), { ...data, version: 2, payload: "á".repeat(475001) }),
    { code: "permission-denied" },
  );
  await setDoc(target(a), { ...data, version: 2, payload: "á".repeat(475000) });
  console.log("OK reglas de propietario, invitado, versión y esquema");
} finally {
  await Promise.all([a, b, guest, unverified].map(terminate));
}
