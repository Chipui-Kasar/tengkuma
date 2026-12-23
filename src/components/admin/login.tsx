import React, { useState } from "react";
import { adminApi } from "./admin-api";
import styles from "./admin.module.scss";
import { Field, Notice, NoticeLine } from "./fields";

const Login = () => {
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState<Notice>(null);
  const [isBusy, setIsBusy] = useState(false);

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsBusy(true);
    setNotice(null);
    try {
      await adminApi("POST", "session", { password });
      window.location.reload();
    } catch (error: any) {
      setNotice({ text: error.message, isError: true });
      setIsBusy(false);
    }
  };

  return (
    <main className={styles.login}>
      <form onSubmit={signIn}>
        <h1 className="display">Site admin</h1>
        <input
          type="text"
          name="username"
          autoComplete="username"
          defaultValue="admin"
          hidden
        />
        <Field
          label="Password"
          type="password"
          required
          value={password}
          onChange={setPassword}
        />
        <button type="submit" className="btn" disabled={isBusy}>
          {isBusy ? "Signing in…" : "Sign in"}
        </button>
        <NoticeLine notice={notice} />
      </form>
    </main>
  );
};

export default Login;
