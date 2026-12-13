import styles from "./SplitFields.module.css";

const FIELDS = [
  { label: "Name", value: "Ada Lin" },
  { label: "Email", value: "ada@example.com" },
  { label: "Role", value: "Product designer" },
  { label: "Company", value: "Northwind" },
];

export default function SplitFields() {
  return (
    <div className={styles.root}>
      <form
        className={styles.group}
        onSubmit={(event) => event.preventDefault()}
      >
        {FIELDS.map((field) => (
          <label
            key={field.label}
            className={styles.row}
            onMouseDown={(event) => {
              const input = event.currentTarget.querySelector("input");
              if (!input || event.target === input) return;
              event.preventDefault();
              input.focus();
            }}
          >
            <span className={styles.label}>{field.label}</span>
            <input
              className={styles.input}
              defaultValue={field.value}
              autoComplete="off"
              spellCheck={false}
            />
          </label>
        ))}
      </form>
    </div>
  );
}
