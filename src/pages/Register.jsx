import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import ResolveLogo from "../components/ResolveLogo";

import "../styles/register.css";
import { apiRequest } from "../services/api";

function Register() {

  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");
  const [gender, setGender] = useState("");

  const [error, setError] = useState("");

  const handleRegister = async (e) => {

    e.preventDefault();

    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      await apiRequest("/auth/register", { method: "POST", body: JSON.stringify({ name, email, username, password, gender }) });
      navigate("/login");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (

    <div className="auth-page">

      <div className="auth-card">

        <ResolveLogo className="auth-logo" />

        <p className="auth-label">
          CREATE ACCOUNT
        </p>

        <h1>
          Register
        </h1>

        <p className="auth-subtitle">
          Create your Resolve360 account.
        </p>

        <form onSubmit={handleRegister}>

          {/* NAME */}

          <div className="input-group">

            <label>
              Full Name
            </label>

            <input
              type="text"
              placeholder="Enter your name"
              maxLength={150}
              value={name}
              onChange={(e) =>
                setName(e.target.value)
              }
              required
            />

          </div>


          {/* EMAIL */}

          <div className="input-group">

            <label>
              Email
            </label>

            <input
              type="email"
              placeholder="Enter your email"
              maxLength={254}
              value={email}
              onChange={(e) =>
                setEmail(e.target.value)
              }
              required
            />

          </div>


          {/* USERNAME */}

          <div className="input-group">

            <label>
              Username
            </label>

            <input
              type="text"
              placeholder="Choose a username"
              maxLength={80}
              value={username}
              onChange={(e) =>
                setUsername(e.target.value)
              }
              required
            />

          </div>


          {/* PASSWORD */}

          <div className="input-group">

            <label>
              Password
            </label>

            <input
              type="password"
              placeholder="Create a password"
              minLength={8}
              maxLength={128}
              value={password}
              onChange={(e) =>
                setPassword(e.target.value)
              }
              required
            />

          </div>


          {/* CONFIRM PASSWORD */}

          <div className="input-group">

            <label>
              Confirm Password
            </label>

            <input
              type="password"
              placeholder="Confirm your password"
              value={confirmPassword}
              onChange={(e) =>
                setConfirmPassword(e.target.value)
              }
              required
            />

          </div>


          {/* GENDER */}

          <div className="input-group">

            <label>
              Gender
            </label>

            <select
              value={gender}
              onChange={(e) =>
                setGender(e.target.value)
              }
              required
            >

              <option value="">
                Select gender
              </option>

              <option value="Female">
                Female
              </option>

              <option value="Male">
                Male
              </option>

              <option value="Other">
                Other
              </option>

            </select>

          </div>

          {/* ERROR */}

          {error && (

            <p className="auth-error">
              {error}
            </p>

          )}


          {/* BUTTON */}

          <button
            type="submit"
            className="auth-submit"
          >
            Create Account →
          </button>

        </form>


        <p className="auth-switch">

          Already have an account?{" "}

          <Link to="/login">
            Login
          </Link>

        </p>

      </div>

    </div>
  );
}

export default Register;
