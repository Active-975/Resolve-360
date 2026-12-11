import { useState } from "react";
import { InputField, SelectField, TextareaField } from "../components/form/FormFields";
import "../styles/fee-learning.css";

export default function FormExample() {
  const [form, setForm] = useState({ name: "", email: "", category: "", description: "" });
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState("");

  function updateField(event) {
    setForm((previous) => ({ ...previous, [event.target.name]: event.target.value }));
    setErrors((previous) => ({ ...previous, [event.target.name]: "" }));
    setSuccess("");
  }

  function validate() {
    const next = {};
    if (!form.name.trim()) next.name = "Name is required.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = "Enter a valid email.";
    if (!form.category) next.category = "Choose a category.";
    if (form.description.trim().length < 10) next.description = "Write at least 10 characters.";
    return next;
  }

  function submit(event) {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) {
      setSuccess("Validation passed. Demo form submitted successfully.");
      setForm({ name: "", email: "", category: "", description: "" });
    }
  }

  return <section className="fee-form-demo">
    <div className="fee-heading"><p className="fee-eyebrow">REUSABLE FORM COMPONENTS</p><h1>Form validation demo</h1><p>Controlled inputs, custom validation, and accessible error messages.</p></div>
    <form className="fee-panel fee-form" onSubmit={submit} noValidate>
      <InputField label="Full name" name="name" value={form.name} onChange={updateField} placeholder="Your name" error={errors.name} required />
      <InputField label="Email" name="email" type="email" value={form.email} onChange={updateField} placeholder="you@example.com" error={errors.email} required />
      <SelectField label="Category" name="category" value={form.category} onChange={updateField} error={errors.category} required options={[
        { value: "infrastructure", label: "Infrastructure" }, { value: "hostel", label: "Hostel" }, { value: "technical", label: "Technical" }
      ]} />
      <TextareaField label="Description" name="description" value={form.description} onChange={updateField} placeholder="At least 10 characters" error={errors.description} required maxLength={300} />
      {success && <p className="fee-success" role="status">{success}</p>}
      <button className="fee-button" type="submit">Validate and submit</button>
    </form>
  </section>;
}
