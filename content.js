// EDIT ME: everything shown in cards, lists and tabs on the page.
// Add an item: copy a { ... } block, paste it below, change the text. Remove one: delete its block.
// Reorder: move blocks around. Keep the comma after every block and the quotes round every text.
// Use <strong>...</strong> for bold. Headings and one-off sentences are in index.html.
const CONTENT = {

  // ---------- HERO ----------
  stats: [
    { value: "3rd", label: "Year of BSc" },
    { value: "~9.6k", label: "Model params" },
    { value: "~80%", label: "Val. accuracy" },
  ],

  // Numbered 01, 02, 03... automatically.
  highlights: [
    { tag: "Racing", title: "ARUS Racing", text: "Autonomous driving and control software for Formula Student Driverless." },
    { tag: "Vision", title: "Image Classifier", text: "10 fruit classes at 64x64 with a GhostNet under 10k parameters." },
    { tag: "Drones", title: "Drone Control", text: "Commands, telemetry and obstacle simulation over MAVLink." },
  ],
  heroTags: ["ROS2", "C++", "Python", "PyTorch", "ArduPilot", "Docker"],

  // ---------- ABOUT ----------
  education: [
    {
      title: "Universität Mannheim",
      date: "Sep 2026 – Jun 2027, Mannheim",
      text: "Erasmus in <strong>Business Informatics & Data Science</strong>: master's-level courses in Machine Learning, data analysis, enterprise systems design and SAP.",
    },
    {
      title: "University of Seville",
      date: "2024 – present, Seville (3rd year)",
      text: "<strong>BSc in Software Engineering</strong>: data structures, software architecture, databases, operating systems and networks.",
    },
  ],
  points: [
    { title: "Next project: Drone Manager", text: "An MVC system connecting phone, backend and onboard computer." },
    { title: "Further training", text: "Machine Learning and AI engineering: LLMs, RAG and model deployment." },
    { title: "Languages", text: "Spanish (native), English (advanced), German (basic)." },
  ],

  // ---------- WORK ----------
  // Each block is one big card. "scene" is the live sketch on it, drawn by scenes.js:
  // "track", "fruit", "drone", "disk" or "relay". Leave it out for a card without one.
  jobs: [
    {
      label: "Formula Student Driverless",
      date: "Feb – Sep 2026, Seville",
      title: "ARUS Racing — software engineer",
      scene: "track",
      text: "Autonomous driving and control software with ROS2 and C++, plus an automated simulation testing system and rosbag analysis tools.",
      metrics: [
        { value: "ROS2", label: "Middleware" },
        { value: "C++", label: "Control software" },
        { value: "Simulation", label: "Automated testing" },
        { value: "Rosbag", label: "Analysis tools" },
      ],
    },
  ],

  // Tabs, numbered automatically.
  steps: [
    { title: "Scout", text: "Reads the brief, the codebase and the people. Writes down what done looks like before anything gets built." },
    { title: "Build", text: "Small, working slices. Every slice runs in a real browser before it counts." },
    { title: "Critique", text: "Each slice gets reviewed against the brief. Anything that doesn't serve it gets cut." },
    { title: "Ship", text: "Deployed, measured, handed over with notes the next person can actually use." },
  ],

  // ---------- PROJECTS ----------
  // One filter button per name here. A project's "filter" must match one of them.
  filters: ["Robotics", "AI", "Security"],
  projects: [
    {
      filter: "AI",
      label: "Computer vision",
      date: "2026",
      title: "Image Classifier",
      scene: "fruit",
      text: "A GhostNet with ~9.6k parameters that classifies 10 fruit classes at 64x64, trained with heavy GPU data augmentation. Reached ~80% validation accuracy.",
      tags: ["PyTorch", "GhostNet"],
    },
    {
      filter: "Robotics",
      label: "Robotics",
      date: "2026",
      title: "Drone Control",
      scene: "drone",
      text: "pymavlink scripts for commands and telemetry, 3D simulation with obstacles in Gazebo, and manual control from an ESP32 over WebSockets.",
      tags: ["ArduPilot", "MAVLink", "Gazebo", "ESP32"],
    },
    {
      filter: "Security",
      label: "Cybersecurity",
      date: "2025",
      title: "Cyber Lab",
      scene: "disk",
      text: "Offensive tooling against vulnerable VMs I designed, system auditing and defence, and disk image forensics with Autopsy.",
      tags: ["Kali Linux", "VMs", "Autopsy"],
    },
    {
      filter: "Robotics",
      label: "Robotics",
      date: "Up next",
      title: "Drone Manager",
      scene: "relay",
      text: "An MVC system connecting phone, backend and onboard computer, simulated with an ESP32 and a Raspberry Pi.",
      tags: ["MVC", "ESP32", "Raspberry Pi"],
    },
  ],

  // ---------- STACK ----------
  // Tools that also appear in a project's "tags" become buttons that show those projects.
  stack: [
    { title: "Languages", tags: ["Python", "Java", "C", "C++", "SQL"] },
    { title: "Development", tags: ["Git", "GitHub", "Docker", "REST APIs", "Spring Boot", "Linux", "Bash"] },
    { title: "Robotics & AI", tags: ["ArduPilot", "MAVLink", "Gazebo", "PyTorch", "ROS2", "Arduino", "ESP32", "Raspberry Pi"] },
  ],

  // ---------- CONTACT ----------
  email: "bernyj100@gmail.com",
  city: "Mannheim", // for the clock
  timeZone: "Europe/Berlin",
  links: [
    { title: "GitHub", url: "https://github.com/alpacioncio34" },
    { title: "LinkedIn", url: "https://www.linkedin.com/in/bernardo-carro-rold%C3%A1n-b2025a38b/" },
    { title: "Back to top", url: "#top" },
  ],
};
