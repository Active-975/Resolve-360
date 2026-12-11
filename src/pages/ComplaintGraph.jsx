import React from "react";

import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from "recharts";


function ComplaintGraph({ complaints = [], type }) {


  /* =========================
     CATEGORY DATA
  ========================= */

  const categoryCounts = {};

  complaints.forEach((complaint) => {

    const category =
      complaint.category ||
      "General";

    if (categoryCounts[category]) {

      categoryCounts[category] =
        categoryCounts[category] + 1;

    } else {

      categoryCounts[category] = 1;

    }

  });


  const categoryData =
    Object.keys(categoryCounts).map(
      (category) => ({
        category: category,
        complaints: categoryCounts[category]
      })
    );


  /* =========================
     STATUS DATA
  ========================= */

  const resolved = complaints.filter((complaint) =>
    ["Resolved", "Awaiting Confirmation", "Closed"].includes(complaint.status)
  ).length;


  const pending = complaints.filter((complaint) =>
    complaint.status === "Pending" || !complaint.status
  ).length;


  const inProgress =
    complaints.filter(
      (complaint) =>
        complaint.status === "In Progress"
    ).length;



  const statusData = [
    { name: "Pending", value: pending },
    { name: "In Progress", value: inProgress },
    { name: "Resolved", value: resolved }
  ].filter(
    (item) => item.value > 0
  );


  /* =========================
     TREND DATA
  ========================= */

  const trendCounts = {};

  complaints.forEach((complaint) => {

    if (!complaint.createdAt) {
      return;
    }

    const date =
      new Date(complaint.createdAt);

    if (isNaN(date.getTime())) {
      return;
    }

    const day =
      date.toLocaleDateString(
        "en-US",
        {
          weekday: "short"
        }
      );

    if (trendCounts[day]) {

      trendCounts[day] =
        trendCounts[day] + 1;

    } else {

      trendCounts[day] = 1;

    }

  });


  const weekDays = [
    "Mon",
    "Tue",
    "Wed",
    "Thu",
    "Fri",
    "Sat",
    "Sun"
  ];


  const trendData =
    weekDays.map(
      (day) => ({
        day: day,
        complaints:
          trendCounts[day] || 0
      })
    );


  /* =========================
     NO DATA
  ========================= */

  const noData =
    complaints.length === 0;


  /* =========================
     CATEGORY GRAPH
  ========================= */

  if (type === "category") {

    return (
      <div className="graph-container">

        <div className="graph-header">

          <div>

            <h2>
              Complaints by Category
            </h2>

            <p>
              Distribution of complaints across categories
            </p>

          </div>

        </div>


        {noData ? (

          <div className="graph-empty">

            <span>
              📊
            </span>

            <p>
              No complaint data available yet.
            </p>

          </div>

        ) : (

          <ResponsiveContainer
            width="100%"
            height={320}
          >

            <BarChart
              data={categoryData}
            >

              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis
                dataKey="category"
                tick={{
                  fontSize: 11
                }}
              />

              <YAxis />

              <Tooltip />

              <Bar
                dataKey="complaints"
                name="Complaints"
                fill="#a855f7"
                radius={[
                  8,
                  8,
                  0,
                  0
                ]}
              />

            </BarChart>

          </ResponsiveContainer>

        )}

      </div>
    );
  }


  /* =========================
     STATUS GRAPH
  ========================= */

  if (type === "status") {

    return (
      <div className="graph-container">

        <div className="graph-header">

          <div>

            <h2>
              Complaint Status
            </h2>

            <p>
              Current status of all complaints
            </p>

          </div>

        </div>


        {noData ? (

          <div className="graph-empty">

            <span>
              🥧
            </span>

            <p>
              No complaint data available yet.
            </p>

          </div>

        ) : (

          <ResponsiveContainer
            width="100%"
            height={320}
          >

            <PieChart>

              <Pie
                data={statusData}
                cx="50%"
                cy="45%"
                outerRadius={95}
                dataKey="value"
                nameKey="name"
                label
              >

                <Cell fill="#ef4444" />
                <Cell fill="#f59e0b" />
                <Cell fill="#22c55e" />

              </Pie>

              <Tooltip />

              <Legend />

            </PieChart>

          </ResponsiveContainer>

        )}

      </div>
    );
  }


  /* =========================
     TREND GRAPH
  ========================= */

  if (type === "trend") {

    return (
      <div className="graph-container">

        <div className="graph-header">

          <div>

            <h2>
              Complaint Trend
            </h2>

            <p>
              Complaints submitted by day
            </p>

          </div>

          <span className="trend-label">
            Weekly Overview
          </span>

        </div>


        <ResponsiveContainer
          width="100%"
          height={320}
        >

          <LineChart
            data={trendData}
          >

            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
            />

            <XAxis
              dataKey="day"
            />

            <YAxis />

            <Tooltip />

            <Line
              type="monotone"
              dataKey="complaints"
              name="Complaints"
              stroke="#a855f7"
              strokeWidth={3}
              dot={{
                r: 5
              }}
              activeDot={{
                r: 7
              }}
            />

          </LineChart>

        </ResponsiveContainer>

      </div>
    );
  }


  return null;
}


export default ComplaintGraph;