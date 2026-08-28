const width = 1400;
const radius = width / 2;

// SVG
const svg = d3
  .select("#chart")
  .attr("viewBox", [-width / 2, -width / 2, width, width]);

const zoomGroup = svg.append("g");

// TREE
const tree = d3.tree().size([2 * Math.PI, radius - 180]);

let originalData = [];

// FILTER CARD TOGGLES
initializeFilterCardToggles();

// ============================
// LOAD DATA
// ============================

d3.json("api/getData.php").then((data) => {
  console.log(data);
  originalData = data;

  // ============================
  // INIT FILTER
  // ============================

  initializeYearFilter(data);

  // ============================
  // INITIAL RENDER
  // ============================

  renderTree(data);
  updateStats(data);
  // ============================
  // APPLY FILTER
  // ============================

  document.getElementById("applyFilter").addEventListener("click", () => {
    const filteredData = applyFilters(originalData);

    renderTree(filteredData);
    updateStats(filteredData);
  });

  document.getElementById("clearFilter").addEventListener("click", () => {
    resetFilters();

    renderTree(originalData);
    updateStats(originalData);
  });
});

// ============================
// YEAR FILTER
// ============================

function initializeYearFilter(data) {
  const yearFilter = document.getElementById("yearFilter");

  const years = [...new Set(data.map((d) => d.Year))];

  years.sort();

  years.forEach((year) => {
    const option = document.createElement("option");

    option.value = year;

    option.textContent = year;

    yearFilter.appendChild(option);
  });
}

// ============================
// FILTER CARD TOGGLES
// ============================

function initializeFilterCardToggles() {
  document.querySelectorAll(".filter-card").forEach((card) => {
    const toggleButton = card.querySelector(".filter-card-toggle");

    if (!toggleButton) {
      return;
    }

    toggleButton.addEventListener("click", () => {
      const isCollapsed = card.classList.toggle("collapsed");

      toggleButton.textContent = isCollapsed ? "+" : "−";
      toggleButton.setAttribute("aria-expanded", String(!isCollapsed));
    });
  });
}

// ============================
// RESET FILTERS
// ============================

function resetFilters() {
  document.getElementById("yearFilter").value = "all";

  document
    .querySelectorAll('.checkbox-group input[type="checkbox"]')
    .forEach((checkbox) => {
      checkbox.checked = false;
    });
}

// ============================
// APPLY FILTER
// ============================

function applyFilters(data) {
  const selectedYear = document.getElementById("yearFilter").value;

  // QUARTER
  const quarterCheckboxes = document.querySelectorAll(
    ".quarter-group input[type='checkbox']",
  );

  let selectedQuarters = [];

  quarterCheckboxes.forEach((cb) => {
    if (cb.checked && cb.value.startsWith("Q")) {
      selectedQuarters.push(cb.value);
    }
  });

  // CATEGORY
  let selectedCategories = [];

  document
    .querySelectorAll(".category-group input[type='checkbox']")
    .forEach((cb) => {
      if (cb.checked && !cb.value.startsWith("Q")) {
        selectedCategories.push(cb.value);
      }
    });

  // CUSTOMER SEGMENT
  let selectedSegments = [];

  document
    .querySelectorAll(".segment-group input[type='checkbox']")
    .forEach((cb) => {
      if (cb.checked) {
        selectedSegments.push(cb.value);
      }
    });

  // FILTER DATA
  const filtered = data.filter((d) => {
    // YEAR
    const yearMatch = selectedYear === "all" || d.Year === selectedYear;

    // QUARTER
    const quarterMatch =
      selectedQuarters.length === 0 || selectedQuarters.includes(d.Quarter);

    // CATEGORY
    const categoryMatch =
      selectedCategories.length === 0 ||
      selectedCategories.includes(d.Category);

    // CUSTOMER SEGMENT
    const segmentMatch =
      selectedSegments.length === 0 || selectedSegments.includes(d.Segment);

    return yearMatch && quarterMatch && categoryMatch && segmentMatch;
  });

  return filtered;
}

// ============================
// RENDER TREE
// ============================

function renderTree(data) {
  // CLEAR OLD TREE
  zoomGroup.selectAll("*").remove();

  // ============================
  // BUILD HIERARCHY
  // ============================

  const hierarchy = {
    name: "All Sales",
    sales: 0,
    profit: 0,
    children: [],
  };

  data.forEach((item) => {
    const sales = Number(item.Sales);
    const profit = Number(item.Profit);

    hierarchy.sales += sales;
    hierarchy.profit += profit;
    // YEAR
    let yearNode = hierarchy.children.find((d) => d.name === item.Year);

    if (!yearNode) {
      yearNode = {
        name: item.Year,
        sales: 0,
        profit: 0,
        children: [],
      };

      hierarchy.children.push(yearNode);
    }
    yearNode.sales += sales;
    yearNode.profit += profit;

    // QUARTER
    let quarterNode = yearNode.children.find((d) => d.name === item.Quarter);

    if (!quarterNode) {
      quarterNode = {
        name: item.Quarter,
        sales: 0,
        profit: 0,
        children: [],
      };

      yearNode.children.push(quarterNode);
    }
    quarterNode.sales += sales;
    quarterNode.profit += profit;

    // MONTH
    let monthNode = quarterNode.children.find((d) => d.name === item.Month);

    if (!monthNode) {
      monthNode = {
        name: item.Month,
        sales: 0,
        profit: 0,
        children: [],
      };

      quarterNode.children.push(monthNode);
    }
    monthNode.sales += sales;
    monthNode.profit += profit;

    // CATEGORY
    let categoryNode = monthNode.children.find((d) => d.name === item.Category);

    if (!categoryNode) {
      categoryNode = {
        name: item.Category,
        sales: 0,
        profit: 0,
      };

      monthNode.children.push(categoryNode);
    }
    categoryNode.sales += sales;
    categoryNode.profit += profit;
  });

  // ============================
  // D3 HIERARCHY
  // ============================

  const root = d3.hierarchy(hierarchy);

  tree(root);

  // ============================
  // LINKS
  // ============================

  zoomGroup
    .append("g")
    .selectAll("path")
    .data(root.links())
    .join("path")
    .attr("fill", "none")
    .attr("stroke", "#374151")
    .attr("stroke-opacity", 0.7)
    .attr("stroke-width", 1.2)
    .attr(
      "d",
      d3
        .linkRadial()
        .angle((d) => d.x)
        .radius((d) => d.y),
    );

  // ============================
  // NODES
  // ============================

  zoomGroup
    .append("g")
    .selectAll("circle")
    .data(root.descendants())
    .join(
      (enter) =>
        enter
          .append("circle")
          .attr("opacity", 0)
          .transition()
          .duration(800)
          .attr("opacity", 1),

      (update) => update,

      (exit) => exit.remove(),
    )
    .attr(
      "transform",
      (d) => `
            rotate(${(d.x * 180) / Math.PI - 90})
            translate(${d.y},0)
        `,
    )
    .attr("r", (d) => {
      if (d.depth === 0) return 12;
      if (d.depth === 1) return 9;
      if (d.depth === 2) return 8;
      if (d.depth === 3) return 7;

      return 6;
    })
    .attr("fill", (d) => {
      if (d.depth === 0) return "#84cc16";

      if (d.depth === 1) return "#38bdf8";

      if (d.depth === 2) return "#f59e0b";

      if (d.depth === 3) return "#c084fc";

      return "#e5e7eb";
    })

    .style("filter", "drop-shadow(0 0 8px rgba(132,204,22,0.5))")

    .on("mouseover", function (event, d) {
      d3.select(this).transition().duration(200).attr("r", 12);

      const tooltip = document.getElementById("tooltip");

      tooltip.style.opacity = 1;

      const profit = d.data.profit || 0;
      const profitColor = profit >= 0 ? "#22c55e" : "#ef4444";
      const profitSign = profit >= 0 ? "+" : "";

      tooltip.innerHTML = `
        <strong>${d.data.name}</strong><br>
        Sales: $${Math.round(d.data.sales || 0).toLocaleString()}<br>
        <span style="color: ${profitColor};">Profit: ${profitSign}$${Math.round(profit).toLocaleString()}</span>
    `;
    })

    .on("mousemove", function (event) {
      const tooltip = document.getElementById("tooltip");

      tooltip.style.left = event.pageX + 20 + "px";

      tooltip.style.top = event.pageY + 20 + "px";
    })

    .on("mouseout", function (event, d) {
      d3.select(this)
        .transition()
        .duration(200)
        .attr("r", (d) => {
          if (d.depth === 0) return 10;
          if (d.depth === 1) return 7;
          if (d.depth === 2) return 6;
          if (d.depth === 3) return 5;

          return 4;
        });

      const tooltip = document.getElementById("tooltip");

      tooltip.style.opacity = 0;
    });

  // ============================
  // LABELS
  // ============================

  zoomGroup
    .append("g")
    .selectAll("text")
    .data(root.descendants())
    .join("text")
    .attr(
      "transform",
      (d) => `
            rotate(${(d.x * 180) / Math.PI - 90})
            translate(${d.y},0)
            rotate(${d.x >= Math.PI ? 180 : 0})
        `,
    )
    .attr("dy", "0.31em")
    .attr("x", (d) => (d.x < Math.PI ? 12 : -12))
    .attr("text-anchor", (d) => (d.x < Math.PI ? "start" : "end"))
    .style("fill", "#f8fafc")
    .style("font-size", (d) => {
      if (d.depth === 0) return "22px";

      if (d.depth === 1) return "17px";

      if (d.depth === 2) return "15px";

      return "12px";
    })
    .text((d) => d.data.name);
}

// ============================
// ZOOM
// ============================

const zoom = d3
  .zoom()

  .scaleExtent([0.5, 5])

  .on("zoom", (event) => {
    zoomGroup.attr("transform", event.transform);
  });

svg.call(zoom);

// ============================
// UPDATE STATS
// ============================

function updateStats(data) {
  // TOTAL RECORDS
  document.getElementById("totalRecords").textContent = data.length;

  // TOTAL SALES
  const totalSales = data.reduce((sum, d) => sum + Number(d.Sales), 0);
  document.getElementById("totalSales").textContent =
    "$" + Math.round(totalSales).toLocaleString();

  // TOTAL PROFIT
  const totalProfit = data.reduce((sum, d) => sum + Number(d.Profit), 0);
  const profitElement = document.getElementById("totalProfit");
  const profitColor = totalProfit >= 0 ? "#d8b4fe" : "#ef4444";
  profitElement.textContent = "$" + Math.round(totalProfit).toLocaleString();
  profitElement.style.color = profitColor;

  // TOTAL CUSTOMERS
  const totalCustomers = new Set(data.map((d) => d.Customer_ID)).size;
  document.getElementById("totalCustomers").textContent = totalCustomers;
}

// ============================
// FIT SCREEN BUTTON
// ============================

document
  .getElementById("fitButton")

  .addEventListener("click", () => {
    svg
      .transition()

      .duration(800)

      .call(
        zoom.transform,

        d3.zoomIdentity,
      );
  });
