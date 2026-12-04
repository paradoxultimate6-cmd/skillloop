import { BranchCatalog, Department, QuizTopic } from "../types/skillloop";

export const BTECH_BRANCHES: BranchCatalog[] = [
  {
    code: "CSE",
    fullName: "Computer Science & Engineering",
    focus: "Core algorithms, full-stack web engineering, operating systems, databases, and scalable cloud systems.",
    courses: [
      { id: "cse-dsa", title: "Data Structures and Algorithms", level: "Intermediate", category: "Core CS", summary: "Trees, graphs, dynamic programming, and interview problem-solving." },
      { id: "cse-react", title: "React & TypeScript", level: "Intermediate", category: "Full-Stack", summary: "Modern component architecture, hooks, state management, and SPAs." },
      { id: "cse-python", title: "Python Backend Engineering", level: "Beginner", category: "Backend", summary: "APIs with Flask/FastAPI, async jobs, and clean modular Python." },
      { id: "cse-sql", title: "DBMS & SQL Databases", level: "Beginner", category: "Data", summary: "Schema normalization, indexing, joins, and query optimization." },
      { id: "cse-os", title: "Operating Systems & Linux", level: "Intermediate", category: "Systems", summary: "Processes, threads, concurrency, memory management, and shell scripting." },
      { id: "cse-docker", title: "Docker & System Design", level: "Advanced", category: "Cloud", summary: "Containerization, caching, load balancing, and microservices." },
    ],
  },
  {
    code: "CSD/AIML",
    fullName: "Computer Science & Design / AI & Machine Learning",
    focus: "Human-centered product design paired with practical deep learning, computer vision, and generative AI.",
    courses: [
      { id: "aiml-ml", title: "Machine Learning", level: "Intermediate", category: "AI/ML", summary: "Supervised/unsupervised learning, scikit-learn pipelines, and evaluation." },
      { id: "aiml-dl", title: "Deep Learning & PyTorch", level: "Advanced", category: "AI/ML", summary: "Neural networks, backpropagation, CNNs, and model training." },
      { id: "aiml-cv", title: "Computer Vision & OpenCV", level: "Intermediate", category: "Vision", summary: "Image segmentation, object detection, and real-time video pipelines." },
      { id: "aiml-genai", title: "Generative AI & LLMs", level: "Intermediate", category: "GenAI", summary: "Embeddings, RAG workflows, fine-tuning, and agentic tool use." },
      { id: "aiml-uiux", title: "UI/UX Design & Figma", level: "Beginner", category: "Design", summary: "Design systems, wireframing, user flows, and interactive prototypes." },
      { id: "aiml-hci", title: "Human-Computer Interaction", level: "Intermediate", category: "Design", summary: "Usability testing, accessibility, and interactive product research." },
    ],
  },
  {
    code: "AI and Data Science",
    fullName: "Artificial Intelligence & Data Science",
    focus: "Statistical modeling, data engineering, natural language processing, and visual analytics at scale.",
    courses: [
      { id: "aids-py", title: "Python Data Analysis", level: "Beginner", category: "Analytics", summary: "Pandas, NumPy, exploratory data analysis, and data cleaning." },
      { id: "aids-nlp", title: "NLP & Transformers", level: "Advanced", category: "NLP", summary: "Tokenization, TF-IDF, text classification, and transformer architectures." },
      { id: "aids-stats", title: "Probability & Statistical Inference", level: "Intermediate", category: "Math", summary: "Hypothesis testing, Bayesian reasoning, and A/B experimentation." },
      { id: "aids-bi", title: "Power BI & Data Visualization", level: "Beginner", category: "BI", summary: "Interactive dashboards, KPI modeling, and storytelling with data." },
      { id: "aids-spark", title: "Big Data & Apache Spark", level: "Advanced", category: "Data Eng", summary: "Distributed data processing, ETL pipelines, and Parquet workflows." },
      { id: "aids-ts", title: "Time Series Forecasting", level: "Intermediate", category: "Modeling", summary: "ARIMA, Prophet, and temporal feature engineering." },
    ],
  },
  {
    code: "ISE",
    fullName: "Information Science & Engineering",
    focus: "Enterprise software engineering, web security, distributed APIs, automated testing, and cloud delivery.",
    courses: [
      { id: "ise-sec", title: "Web Security & OWASP", level: "Intermediate", category: "Security", summary: "Authentication hardening, XSS/CSRF prevention, and threat modeling." },
      { id: "ise-api", title: "REST & GraphQL API Design", level: "Intermediate", category: "Backend", summary: "OpenAPI specs, versioning, rate limiting, and schema validation." },
      { id: "ise-java", title: "Java & Spring Boot", level: "Intermediate", category: "Enterprise", summary: "Dependency injection, JPA persistence, and enterprise services." },
      { id: "ise-cicd", title: "Software Testing & CI/CD", level: "Beginner", category: "DevOps", summary: "Unit/integration testing with pytest/Vitest and GitHub Actions." },
      { id: "ise-git", title: "Git & Collaborative Workflows", level: "Beginner", category: "Tooling", summary: "Branching strategies, rebasing, pull requests, and code reviews." },
      { id: "ise-dist", title: "Distributed Systems", level: "Advanced", category: "Systems", summary: "Consensus, replication, eventual consistency, and message queues." },
    ],
  },
  {
    code: "ECE",
    fullName: "Electronics & Communication Engineering",
    focus: "Embedded firmware, VLSI digital hardware, PCB layout, IoT edge devices, and signal processing.",
    courses: [
      { id: "ece-emb", title: "Embedded C", level: "Intermediate", category: "Firmware", summary: "Registers, interrupts, timers, UART/SPI/I2C, and ARM Cortex MCUs." },
      { id: "ece-pcb", title: "PCB Design & KiCad", level: "Intermediate", category: "Hardware", summary: "Schematic capture, multi-layer routing, DRC, and Gerber fabrication." },
      { id: "ece-verilog", title: "Verilog HDL & FPGA", level: "Intermediate", category: "VLSI", summary: "RTL design, FSM synthesis, testbenches, and Vivado simulation." },
      { id: "ece-iot", title: "IoT Sensors & ESP32", level: "Beginner", category: "IoT", summary: "MQTT telemetry, sensor interfacing, and low-power wireless nodes." },
      { id: "ece-dsp", title: "Digital Signal Processing", level: "Advanced", category: "Signals", summary: "FFT, FIR/IIR filter design, and real-time audio/radar filtering." },
      { id: "ece-vlsi", title: "CMOS VLSI Design", level: "Advanced", category: "VLSI", summary: "Transistor sizing, static timing analysis, and physical layout." },
    ],
  },
  {
    code: "EEE",
    fullName: "Electrical & Electronics Engineering",
    focus: "Power electronics, electric drives, smart grids, control systems, and MATLAB/Simulink modeling.",
    courses: [
      { id: "eee-pe", title: "Power Electronics & Converters", level: "Intermediate", category: "Power", summary: "Buck/boost topologies, inverters, PWM control, and EV chargers." },
      { id: "eee-matlab", title: "MATLAB & Simulink", level: "Beginner", category: "Simulation", summary: "Dynamic system simulation, transfer functions, and block modeling." },
      { id: "eee-ctrl", title: "Control Systems Engineering", level: "Intermediate", category: "Control", summary: "PID tuning, Bode plots, state-space analysis, and stability." },
      { id: "eee-grid", title: "Smart Grids & Renewable Integration", level: "Advanced", category: "Energy", summary: "Solar MPPT, microgrids, load flow analysis, and grid protection." },
      { id: "eee-plc", title: "Industrial Drives & Switchgear", level: "Intermediate", category: "Machines", summary: "BLDC/induction motor control, VFDs, and fault protection relays." },
      { id: "eee-spice", title: "LTspice Circuit Simulation", level: "Beginner", category: "Circuits", summary: "Transient, AC sweep, op-amp design, and thermal analysis." },
    ],
  },
  {
    code: "ENTC",
    fullName: "Electronics & Telecommunication Engineering",
    focus: "Wireless 5G communications, RF & microwave circuits, antenna design, optical networks, and embedded Linux.",
    courses: [
      { id: "entc-comm", title: "Digital & Wireless Communication", level: "Intermediate", category: "Telecom", summary: "OFDM, modulation schemes, channel coding, and link budgets." },
      { id: "entc-rf", title: "RF & Microwave Engineering", level: "Advanced", category: "RF", summary: "S-parameters, Smith charts, impedance matching, and LNA design." },
      { id: "entc-ant", title: "Antenna Design & HFSS", level: "Intermediate", category: "RF", summary: "Microstrip patch antennas, radiation patterns, and array synthesis." },
      { id: "entc-5g", title: "5G & SDR (Software Defined Radio)", level: "Advanced", category: "Networks", summary: "GNU Radio, USRP signal capture, massive MIMO, and beamforming." },
      { id: "entc-opt", title: "Optical Fiber Communication", level: "Intermediate", category: "Photonics", summary: "WDM systems, optical amplifiers, and fiber dispersion analysis." },
      { id: "entc-rtos", title: "Embedded Linux & RTOS", level: "Intermediate", category: "Systems", summary: "FreeRTOS tasks, Yocto builds, device trees, and kernel drivers." },
    ],
  },
  {
    code: "Robotics and Automation",
    fullName: "Robotics & Automation Engineering",
    focus: "Autonomous mobile robots, ROS2 software stacks, SLAM, kinematics, industrial PLC/SCADA, and drones.",
    courses: [
      { id: "rob-ros2", title: "ROS2 & Gazebo Simulation", level: "Intermediate", category: "Robotics", summary: "Nodes, topics, TF2 transforms, URDF modeling, and Nav2 stacks." },
      { id: "rob-kin", title: "Robot Kinematics & Dynamics", level: "Intermediate", category: "Mechanics", summary: "Forward/inverse kinematics, DH parameters, and trajectory planning." },
      { id: "rob-slam", title: "Sensor Fusion & SLAM", level: "Advanced", category: "Autonomy", summary: "LiDAR mapping, Kalman filters, IMU fusion, and visual odometry." },
      { id: "rob-plc", title: "PLC & SCADA Automation", level: "Intermediate", category: "Industrial", summary: "Ladder logic, Siemens/Allen-Bradley PLCs, HMI, and factory cells." },
      { id: "rob-drone", title: "Autonomous Drones & Pixhawk", level: "Intermediate", category: "UAV", summary: "PX4 flight stack, ArduPilot missions, ESC tuning, and telemetry." },
      { id: "rob-mech", title: "Mechatronics & Actuators", level: "Beginner", category: "Hardware", summary: "Servo/stepper drivers, encoders, pneumatic control, and motor sizing." },
    ],
  },
  {
    code: "IT",
    fullName: "Information Technology",
    focus: "Cloud infrastructure, Kubernetes DevOps, enterprise networking, cybersecurity, and cross-platform apps.",
    courses: [
      { id: "it-cloud", title: "Cloud Architecture (AWS / GCP)", level: "Intermediate", category: "Cloud", summary: "IAM, serverless compute, object storage, and VPC networking." },
      { id: "it-k8s", title: "DevOps & Kubernetes", level: "Advanced", category: "DevOps", summary: "Pods, Helm charts, Prometheus monitoring, and zero-downtime deploys." },
      { id: "it-cyber", title: "Cybersecurity & Network Defense", level: "Intermediate", category: "Security", summary: "Pen-testing fundamentals, Wireshark packet inspection, and firewalls." },
      { id: "it-mobile", title: "Flutter & Mobile App Dev", level: "Beginner", category: "Mobile", summary: "Cross-platform Android/iOS interfaces and REST state management." },
    ],
  },
  {
    code: "Mechanical",
    fullName: "Mechanical Engineering",
    focus: "3D CAD assembly, finite element analysis, CFD thermal simulation, EV powertrains, and digital manufacturing.",
    courses: [
      { id: "mech-sw", title: "SolidWorks CAD & Assemblies", level: "Intermediate", category: "Design", summary: "Parametric part modeling, sheet metal, GD&T, and motion studies." },
      { id: "mech-ansys", title: "ANSYS FEA Simulation", level: "Advanced", category: "CAE", summary: "Structural stress, modal vibration, meshing, and thermal FEA." },
      { id: "mech-cfd", title: "Computational Fluid Dynamics", level: "Advanced", category: "Fluids", summary: "Turbulence modeling, Fluent boundary conditions, and heat transfer." },
      { id: "mech-cnc", title: "CNC Machining & 3D Printing", level: "Beginner", category: "Manufacturing", summary: "G-code toolpaths, Fusion 360 CAM, and additive prototyping." },
      { id: "mech-ev", title: "EV Powertrain & Battery Thermal", level: "Intermediate", category: "Automotive", summary: "Vehicle dynamics, BMS sizing, and regenerative braking systems." },
    ],
  },
  {
    code: "Civil",
    fullName: "Civil Engineering",
    focus: "Structural modeling, BIM coordination, geospatial surveying, and resilient infrastructure engineering.",
    courses: [
      { id: "civ-cad", title: "AutoCAD 2D/3D Drafting", level: "Beginner", category: "Drafting", summary: "Floor plans, sections, elevations, layers, and plotting standards." },
      { id: "civ-staad", title: "STAAD Pro Structural Analysis", level: "Intermediate", category: "Structures", summary: "RCC frame loads, wind/seismic combinations, and shear/moment checks." },
      { id: "civ-bim", title: "Revit BIM & Coordination", level: "Intermediate", category: "BIM", summary: "3D architectural families, clash detection, and quantity takeoff." },
      { id: "civ-gis", title: "QGIS & Geospatial Surveying", level: "Beginner", category: "Geomatics", summary: "Total station workflows, DEM terrain analysis, and urban mapping." },
    ],
  },
  {
    code: "Aerospace",
    fullName: "Aerospace Engineering",
    focus: "Aerodynamics, flight mechanics, propulsion, composite airframes, and CATIA aircraft surfacing.",
    courses: [
      { id: "aero-cfd", title: "Aerodynamics & Airfoil CFD", level: "Intermediate", category: "Aero", summary: "Lift/drag polars, compressible flow, and boundary layer analysis." },
      { id: "aero-catia", title: "CATIA Aircraft Surface Design", level: "Intermediate", category: "CAD", summary: "Generative shape design, wing ribs, spars, and fuselage lofting." },
      { id: "aero-flight", title: "Flight Dynamics & Stability", level: "Advanced", category: "Control", summary: "6-DOF aircraft equations, longitudinal stability, and autopilot loops." },
      { id: "aero-comp", title: "Composite Materials & Structures", level: "Intermediate", category: "Materials", summary: "CFRP layup analysis, honeycomb sandwich panels, and failure criteria." },
    ],
  },
  {
    code: "Biotechnology",
    fullName: "Biotechnology",
    focus: "Computational genomics, bioinformatics, bioprocess scale-up, and biostatistics.",
    courses: [
      { id: "bio-info", title: "Bioinformatics & Biopython", level: "Intermediate", category: "CompBio", summary: "Sequence alignment, FASTA parsing, protein folding tools, and BLAST." },
      { id: "bio-stats", title: "Biostatistics & R Programming", level: "Beginner", category: "Data", summary: "ANOVA, survival analysis, and clinical assay visualization." },
      { id: "bio-proc", title: "Bioprocess & Fermenter Design", level: "Intermediate", category: "Process", summary: "Upstream/downstream purification, kinetics, and bioreactor scaling." },
    ],
  },
  {
    code: "Chemical",
    fullName: "Chemical Engineering",
    focus: "Process flowsheet simulation, reaction kinetics, instrumentation control, and sustainable materials.",
    courses: [
      { id: "chem-aspen", title: "Aspen Plus Process Simulation", level: "Intermediate", category: "Simulation", summary: "Distillation columns, thermodynamic models, and mass/energy balances." },
      { id: "chem-ctrl", title: "Process Control & P&ID", level: "Intermediate", category: "Control", summary: "Instrumentation loops, cascade control, and HAZOP safety studies." },
      { id: "chem-poly", title: "Polymer & Sustainable Materials", level: "Beginner", category: "Materials", summary: "Polymer characterization, green solvents, and circular synthesis." },
    ],
  },
];

export function getBranchCatalog(code: Department): BranchCatalog {
  return (
    BTECH_BRANCHES.find((b) => b.code === code) ?? BTECH_BRANCHES[0]
  );
}

export const QUIZ_BANK: QuizTopic[] = [
  {
    slug: "python",
    title: "Python",
    normalizedAliases: ["python", "python backend engineering", "python data analysis"],
    description: "Verify core Python syntax, data structures, and functions.",
    questions: [
      { prompt: "Which built-in Python data structure stores unique unordered elements?", options: ["list", "tuple", "set", "dict_keys"], answer: 2 },
      { prompt: "What does `len({'a': 1, 'b': 2})` return?", options: ["1", "2", "4", "TypeError"], answer: 1 },
      { prompt: "Which keyword defines an anonymous single-expression function?", options: ["def", "func", "lambda", "yield"], answer: 2 },
      { prompt: "What is the output of `[x * 2 for x in [1, 2, 3]]`?", options: ["[1, 2, 3]", "[2, 4, 6]", "(2, 4, 6)", "{2, 4, 6}"], answer: 1 },
      { prompt: "Which statement ensures a file object is closed automatically after a block?", options: ["open...close", "try...except", "with open(...) as f:", "finally: open"], answer: 2 },
    ],
  },
  {
    slug: "embedded-c",
    title: "Embedded C",
    normalizedAliases: ["embedded c"],
    description: "Verify bitwise registers, volatile variables, and microcontroller fundamentals.",
    questions: [
      { prompt: "Why is the `volatile` keyword used for hardware status registers in C?", options: ["To speed up arithmetic", "To prevent compiler caching/optimizing away reads", "To allocate flash memory", "To enable floating point math"], answer: 1 },
      { prompt: "Which bitwise expression sets bit 3 of `PORTB` without changing other bits?", options: ["PORTB &= ~(1 << 3)", "PORTB |= (1 << 3)", "PORTB ^= (1 << 3)", "PORTB = (1 << 3)"], answer: 1 },
      { prompt: "What does UART stand for?", options: ["Universal Asynchronous Receiver-Transmitter", "Unified Analog Register Transfer", "Universal Array Reset Timer", "User Access Real-Time"], answer: 0 },
      { prompt: "Which protocol uses SDA and SCL lines with device addressing?", options: ["SPI", "UART", "I2C", "PWM"], answer: 2 },
      { prompt: "What is the main purpose of an Interrupt Service Routine (ISR)?", options: ["Compile code faster", "Respond immediately to hardware events", "Replace main()", "Format EEPROM strings"], answer: 1 },
    ],
  },
  {
    slug: "machine-learning",
    title: "Machine Learning",
    normalizedAliases: ["machine learning", "deep learning pytorch", "nlp transformers"],
    description: "Verify train/test splitting, TF-IDF, cosine similarity, and overfitting prevention.",
    questions: [
      { prompt: "Why should feature scalers or vectorizers be fit only on the training split?", options: ["To reduce disk usage", "To prevent data leakage from the test set", "To increase training epochs", "To make labels binary"], answer: 1 },
      { prompt: "What does cosine similarity measure between two TF-IDF vectors?", options: ["Euclidean distance in pixels", "Cosine of the angle between vectors (direction overlap)", "Difference in vector lengths", "Mean squared error"], answer: 1 },
      { prompt: "Which technique helps detect and prevent overfitting?", options: ["Removing validation data", "Cross-validation and regularization", "Training on test targets", "Duplicating rows"], answer: 1 },
      { prompt: "Which metric gives the harmonic mean of precision and recall?", options: ["MAE", "R-squared", "F1 Score", "Silhouette Score"], answer: 2 },
      { prompt: "In TF-IDF, IDF decreases the weight of words that:", options: ["Appear in almost every document", "Appear only once", "Contain numbers", "Are capitalized"], answer: 0 },
    ],
  },
  {
    slug: "react",
    title: "React & TypeScript",
    normalizedAliases: ["react", "react typescript", "javascript", "ui ux design"],
    description: "Verify component state, props, and Web fundamentals.",
    questions: [
      { prompt: "Which React hook manages local state inside a functional component?", options: ["useFetch", "useState", "useClass", "useRoute"], answer: 1 },
      { prompt: "Why should list items in React include a stable `key` prop?", options: ["Required for CSS Grid", "Helps React track added, changed, or removed items", "Encrypts component props", "Increases font size"], answer: 1 },
      { prompt: "What does `event.preventDefault()` do in a form submit handler?", options: ["Clears localStorage", "Stops the browser from reloading/navigating by default", "Cancels CSS animations", "Deletes form inputs"], answer: 1 },
      { prompt: "Which HTTP method is conventionally idempotent for updating a resource?", options: ["POST", "PUT", "CONNECT", "TRACE"], answer: 1 },
      { prompt: "What does semantic HTML (`<nav>`, `<main>`, `<article>`) improve?", options: ["Accessibility and screen-reader navigation", "SQL query speed", "Compiler RAM limit", "TCP packet size"], answer: 0 },
    ],
  },
  {
    slug: "robotics-cad",
    title: "Robotics, CAD & Simulation",
    normalizedAliases: ["solidworks", "autocad", "ros2 gazebo simulation", "plc scada automation", "matlab"],
    description: "Verify engineering CAD, ROS2, and simulation fundamentals.",
    questions: [
      { prompt: "In ROS2, how do independent nodes commonly stream continuous sensor messages?", options: ["Via SQL tables", "Publish/Subscribe over named Topics", "Via CSS variables", "Manual USB restarts"], answer: 1 },
      { prompt: "What does FEA stand for in structural engineering simulation?", options: ["Fast Edge Assembly", "Finite Element Analysis", "Fluid Energy Algorithm", "Fixed Elevation Angle"], answer: 1 },
      { prompt: "In CAD, what is a parametric constraint?", options: ["A fixed JPEG texture", "A geometric or dimensional rule that updates the model automatically", "A render lighting preset", "A printer driver setting"], answer: 1 },
      { prompt: "What does SLAM stand for in autonomous mobile robotics?", options: ["Simultaneous Localization and Mapping", "Sequential Linear Actuator Motion", "System Level Analog Modulation", "Static Load Assembly Matrix"], answer: 0 },
      { prompt: "Which format is commonly exported for 3D printing from CAD tools?", options: ["MP3", "STL", "CSV", "PDF"], answer: 1 },
    ],
  },
];
