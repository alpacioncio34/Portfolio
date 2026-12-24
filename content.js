// EDIT ME: everything shown in cards, lists and tabs on the page.
// Add an item: copy a { ... } block, paste it below, change the text. Remove one: delete its block.
// Reorder: move blocks around. Keep the comma after every block and the quotes round every text.
// Use <strong>...</strong> for bold. Headings and one-off sentences are in index.html.
const CONTENT = {

  // ---------- HERO ----------
  stats: [
    { value: "3rd", label: "Year of BSc" },
    { value: "9,626", label: "Model params" },
    { value: "82.5%", label: "Val. accuracy" },
  ],

  // Numbered 01, 02, 03... automatically.
  highlights: [
    { tag: "Racing", title: "ARUS Racing", text: "Autonomous driving and control software for Formula Student Driverless." },
    { tag: "Vision", title: "GhostNet", text: "Ten fruits told apart with 9,626 parameters. It runs live on this page." },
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
    { title: "Next semester", text: "Estimating whether people have noticed a mobile robot, in a European Master Team Project." },
    { title: "Also planned: Drone Manager", text: "An MVC system connecting phone, backend and onboard computer." },
    { title: "Further training", text: "Machine Learning and AI engineering: LLMs, RAG and model deployment." },
    { title: "Languages", text: "Spanish (native), English (advanced), German (basic)." },
  ],

  // ---------- WORK ----------
  // "color" (optional) tints a card, its sketch and the page behind it: "blue", "green", "pink", "amber"; red without it.
  // Each block is one big card. "scene" is the live sketch on it, drawn by scenes.js:
  // "track", "ghostnet", "drone", "aware" or "relay". Leave it out for a card without one.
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
  // "size" is optional: "wide" fills the row, "split" fills it with the sketch beside the text.
  // "notes" (optional) are tabs under the card, each with its own sketch: "pointwise", "distill" or "dropout".
  // One filter button per name here. A project's "filter" must match one of them.
  filters: ["Robotics", "AI"],
  projects: [
    {
      filter: "AI",
      size: "wide",
      label: "Computer vision",
      date: "2026",
      title: "GhostNet: a fruit classifier in 9,626 parameters",
      scene: "ghostnet",
      color: "pink",
      text: "The limit was 10,000 parameters for ten kinds of fruit. I compared 22 small architectures, and GhostNet came out ahead: trained the same way, it beat my ResNet by 6.6 points. What you see above is the trained network itself, running in your browser.",
      metrics: [
        { value: "82.5%", label: "Validation accuracy, copies of training images removed" },
        { value: "+6.6 pts", label: "Over a ResNet of the same size" },
        { value: "60%", label: "Of the parameters are pointwise" },
        { value: "1.8M", label: "Multiply-adds per image" },
      ],
      notes: [
        {
          tab: "Pointwise",
          title: "Split the convolution in two",
          text: "A standard 3×3 convolution looks at neighbouring pixels and mixes channels in one go, and pays for both at once. A Ghost module splits the work. A pointwise 1×1 convolution mixes the channels to make half of the output. A depthwise 3×3, with one small filter per channel, derives the other half from it. The saving pays for more channels and more layers.",
          formula: "16·26 + 26·9 = 650, not 16·52·9 = 7,488",
          scene: "pointwise",
        },
        {
          tab: "Distillation",
          title: "Learn from a bigger network",
          text: "A frozen ConvNeXt-Tiny acts as teacher. A label only says “mango”; the teacher also says how much the photo looks like an orange. Raising the temperature brings that out. Every image was scored by a teacher head that had not trained on it, so it can't just repeat the answers. <strong>The outcome:</strong> my best run, the final one, trained without distillation, so I left it switched off.",
          formula: "0.3 · CE(label) + 0.7 · T² · KL(teacher ‖ student)",
          scene: "distill",
        },
        {
          tab: "Dropout",
          title: "Don't lean on one feature",
          text: "Just before the last layer, the image is down to 44 numbers. During training each one is switched off 10% of the time and the rest are scaled up to compensate, so the network can't depend on any single one. I kept the rate low: in my earlier ResNet, more regularisation cost training accuracy and gained nothing in validation. Strong augmentation and averaged weights (EMA) do the rest.",
          formula: "training: x · mask / 0.9, testing: x",
          scene: "dropout",
        },
      ],
      tags: ["PyTorch", "GhostNet", "Knowledge distillation"],
      link: { title: "Code on GitHub", url: "https://github.com/alpacioncio34/Fruit-Classifyer" },
    },
    {
      filter: "Robotics",
      label: "Robotics",
      date: "2026",
      title: "Drone Control",
      scene: "drone",
      color: "blue",
      text: "pymavlink scripts for commands and telemetry, 3D simulation with obstacles in Gazebo, and manual control from an ESP32 over WebSockets.",
      tags: ["ArduPilot", "MAVLink", "Gazebo", "ESP32"],
    },
    {
      filter: "Robotics",
      label: "Robotics",
      date: "Planned",
      title: "Drone Manager",
      scene: "relay",
      color: "amber",
      text: "An MVC system connecting phone, backend and onboard computer, simulated with an ESP32 and a Raspberry Pi.",
      tags: ["MVC", "ESP32", "Raspberry Pi"],
    },
    {
      filter: "Robotics",
      size: "split",
      label: "Robotics",
      date: "Next semester",
      title: "Has that person seen the robot?",
      scene: "aware",
      color: "green",
      text: "Someone in a hallway may be making room for a robot, or may not have noticed it. Next semester I'm joining a team from Mannheim and Babeș-Bolyai University (Cluj) to estimate which from camera images, and turn it into a Python library. The sketch only shows a robot that waits for people: point at it to be the one in its way.",
      tags: ["Computer vision", "Mobile robots"],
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
