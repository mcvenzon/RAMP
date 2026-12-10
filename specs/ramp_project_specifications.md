# RAMP: Integrated Web-Portal for Recyclable Asset Management
**Project Title:** RAMP: Integrated Web-Portal for Recyclable Asset Management featuring Predictive Market Analytics for Local Government Units

**Pilot Locale:** Bayombong, Nueva Vizcaya
**Proponents:** Ms. Essel T. Canaberal, MIT; Mr. Hansen Villanueva; Mr. Edgar Mc Venzon Acierto; Mr. Danielle Angelo Bia

---

## 1. Core Functional Features

### Centralized Inventory & Digital Asset Management
* **Digital Asset Ledger:** Replaces manual paper logs and spreadsheets to record incoming and outgoing recyclable materials (such as PET, HDPE plastics, paper, glass, and aluminum/metals) from collection through final disposition.
* **QR-Based Material Tracking:** Supports QR-code tagging to track high-value recyclable assets across the Material Recovery Facility (MRF) lifecycle.
* **Real-Time Inventory & Resource Recovery Dashboards:** Consolidates live inventory data, recovery rates, and accumulated material volumes across facilities into a unified command center.
* **Storage & Capacity Monitoring:** Tracks warehouse storage and processing space to help operators manage sudden surges in waste volume.
* **Asset-Grading System:** Standardizes the quality grading of processed recyclable materials to ensure reliability for industrial procurement.

### Predictive Market Analytics & Decision Support
* **Price & Valuation Forecasting:** Analyzes historical data and real-time market trends to forecast the market value of specific recyclable materials.
* **Barangay-Level Waste Generation Forecasting:** Predicts future recyclable waste volumes using multivariate factors, including population density, economic status, and seasonal trends (such as agricultural harvest seasons and the Christmas period in Region II).
* **Market-Timing Optimization:** Advises LGU administrators on the optimal timing to sell recovered assets to coincide with peak market prices.
* **Real-Time Trend Visualization:** Displays forecasted pricing and volume trends directly within the web portal dashboard.
* **Continuous Feedback Loop:** Feeds real-time portal transaction and inventory data back into the system to continuously retrain and refine the predictive models.

### B2B Digital Marketplace
* **Direct LGU-to-Recycler Connectivity:** Connects LGUs directly with large-scale industrial recyclers and registered regional buyers, bypassing informal brokers and intermediaries.
* **Multi-MRF Volume Aggregation:** Pools recyclable inventories across multiple facilities so LGUs can achieve industrial-scale transaction volumes.
* **Bidding & Procurement Interface:** Provides a transparent bidding mechanism, buyer directory, and structured procurement workflow.

### Operational Optimization & Automated Reporting
* **Logistics & Resource Allocation Tools:** Supports collection scheduling, transportation logistics, and annual budget allocation planning.
* **Automated Compliance & Financial Reporting:** Generates waste diversion reports and fiscal accountability records to eliminate reporting delays and support municipal revenue targets (projected up to a 15–20% revenue increase and Bayombong's 25% landfill diversion goal).

---

## 2. Technical & System Architecture

| Component | Specification |
| :--- | :--- |
| **Platform Type** | Integrated, mobile-responsive web-based portal accessible via desktops, laptops, smartphones, and tablets |
| **Frontend Stack** | React 18, TypeScript, and Vite, with responsive CSS and client-side form validation |
| **Backend Stack** | Node.js and Express.js API |
| **Database and Authentication** | Supabase PostgreSQL and Supabase Auth; the Express API uses server-side credentials for protected operations |
| **ML Integration** | Separate Python FastAPI service; its prediction endpoint currently returns mock data, with trained forecasting models planned |
| **Data Tracking** | Digital inventory ledger is implemented; QR-based recyclable asset tracking remains planned |

The stack above describes the current application. The predictive analytics and QR tracking capabilities below are target specifications and are not yet implemented in full.

---

## 3. Target Predictive Analytics (LSTM) Specifications

* **Model Type:** Multivariate, stacked Long Short-Term Memory (LSTM) Recurrent Neural Network designed to handle non-linear, volatile sequential time-series data without vanishing gradient limitations.
* **Data Pre-processing:** Raw historical recycling records are saturated to remove outliers and normalized to a range of 0 to 1 using Min-Max (MaxMin) scaling to stabilize gradient descent during training.
* **Data Formatting:** Pre-processed time-series data is transformed into a supervised learning structure using the Sliding Window Technique, creating overlapping pairs of lagged input sequences and future output targets.
* **Neural Network Architecture:**
  * Input layer for multivariate historical and contextual features.
  * One or more hidden LSTM layers (utilizing forget, input, and output gates), each followed by a dropout regularization layer to prevent overfitting.
  * Final dense layer to produce the forecasted output.
* **Training Configuration:** Trained over multiple epochs using the Adam optimizer to minimize the Mean Squared Error (MSE) loss function.
* **Validation Metrics:** Evaluated against a hold-out dataset using Root Mean Squared Error (RMSE) and Mean Absolute Percentage Error (MAPE) prior to API deployment.

---

## 4. User Roles & Access Specifications

| Stakeholder Role | Primary System Functions & Responsibilities |
| :--- | :--- |
| **LGU Administrators & MENRO Officers** | Oversee municipal waste policies, review Predictive Market Analytics for market timing and budgeting, and monitor Resource Recovery Dashboards for fiscal transparency. |
| **MRF Operators & Personnel** | Serve as primary on-site users; log incoming/outgoing inventory in the Digital Asset Ledger, monitor warehouse storage capacity, and manage QR-based asset tracking. |
| **Industrial / Registered Buyers** | Access the B2B marketplace demand side; review graded recyclable assets, participate in the bidding interface, and execute transparent procurement transactions. |

---

## 5. Development, Quality & Regulatory Specifications

* **Development Methodology:** Rapid Application Development (RAD) executed across four iterative phases—Requirements Planning, User Design (prototyping with stakeholder feedback), Construction, and Cutover—to align features with real-world MRF workflows.
* **Software Quality Standard (ISO/IEC 25010:2015):** The portal is engineered and evaluated against eight international software quality characteristics:
  * Functional Suitability
  * Performance Efficiency
  * Compatibility
  * Usability (specifically emphasizing learnability, operability, and user error protection for personnel with varying levels of digital literacy)
  * Reliability
  * Security
  * Maintainability
  * Portability
* **Legal & Institutional Compliance:** Aligned with Republic Act 9003 (Ecological Solid Waste Management Act) and the Extended Producer Responsibility (EPR) Act, with standardized data outputs designed to conform to national reporting requirements from DENR and DOST.
