export function fetchDashboardSummary() {
  return new Promise((resolve, reject) => {
    window.setTimeout(() => {
      const shouldFail = false; // Set true temporarily to test the error state.
      if (shouldFail) {
        reject(new Error("Could not load dashboard data. Please retry."));
      } else {
        resolve({
          total: 12,
          pending: 5,
          inProgress: 4,
          resolved: 3,
          activity: [
            { id: 1, title: "Water dispenser repair", status: "In Progress" },
            { id: 2, title: "Library light replacement", status: "Pending" },
            { id: 3, title: "Classroom projector", status: "Resolved" }
          ]
        });
      }
    }, 650);
  });
}
