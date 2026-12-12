import { randomBytes, scryptSync } from "node:crypto";
import { createInterface } from "node:readline/promises";
import process, { stdin, stdout } from "node:process";
import mysql from "mysql2/promise";

function askForHiddenPassword() {
  if (!stdin.isTTY) throw new Error("Run this command in an interactive terminal.");

  stdout.write("Admin password (12 or more characters): ");
  stdin.setRawMode(true);
  stdin.resume();

  return new Promise((resolve, reject) => {
    let password = "";
    const finish = (error) => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.removeListener("data", onData);
      stdout.write("\n");
      if (error) reject(error);
      else resolve(password);
    };
    const onData = (buffer) => {
      for (const character of buffer.toString("utf8")) {
        if (character === "\u0003") return finish(new Error("Admin setup cancelled."));
        if (character === "\r" || character === "\n") return finish();
        if (character === "\u007f" || character === "\b") {
          password = password.slice(0, -1);
          continue;
        }
        password += character;
      }
    };
    stdin.on("data", onData);
  });
}

async function main() {
  const prompt = createInterface({ input: stdin, output: stdout });
  const name = (await prompt.question("Admin name: ")).trim();
  const email = (await prompt.question("Admin email: ")).trim().toLowerCase();
  prompt.close();

  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Enter a name and a valid email address.");
  }

  const password = await askForHiddenPassword();
  if (password.length < 12) throw new Error("Choose a password with at least 12 characters.");

  const salt = randomBytes(16).toString("hex");
  const passwordHash = `scrypt$${salt}$${scryptSync(password, salt, 64).toString("hex")}`;
  const host = process.env.MYSQL_HOST || "127.0.0.1";
  const connection = await mysql.createConnection({
    host,
    port: Number(process.env.MYSQL_PORT) || 3306,
    user: process.env.MYSQL_USER || "root",
    password: process.env.MYSQL_PASSWORD || "",
    database: process.env.MYSQL_DATABASE || "resolve360",
    allowPublicKeyRetrieval: ["localhost", "127.0.0.1", "::1"].includes(host)
      && process.env.MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL !== "false",
  });

  try {
    await connection.execute(
      `INSERT INTO users (name, email, username, gender, role, hostel, password_hash)
       VALUES (?, ?, ?, '', 'Admin', '', ?)`,
      [name, email, email.split("@")[0], passwordHash],
    );
    stdout.write(`Admin account created for ${email}.\n`);
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      throw new Error("That email address is already registered.", { cause: error });
    }
    throw error;
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
