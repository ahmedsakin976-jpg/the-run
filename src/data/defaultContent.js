export const defaultContent = {
  profile: {
    name: "Md. Shahriyar Ahmed",
    roles: ["Researcher", "Engineer", "Teacher"],
    bio: "Third-year CSE student at Netrokona University, Bangladesh.",
    email: "mdshahariyar8@gmail.com",
    github_url: "https://github.com/ahmed-shahriyar",
    linkedin_url: "https://www.linkedin.com/in/ahmed-shahriyar-655831174/",
    codeforces_handle: "ahmed_shahriyar",
    photo_url: null,
    photo_alt: "",
    resume_url: null,
  },
  skills: ["C++", "JavaScript", "Python", "Dart (exploring)", "React", "Node.js", "Next.js", "Supabase", "MySQL", "OpenCV", "Scikit-learn", "CNNs"].map((name, sort_order) => ({ id: name, name, level: null, exploring: name === "Dart (exploring)", visible: true, sort_order })),
  projects: [
    { title: "Educational Institution Management and Analytics", description: "[PLACEHOLDER]", stack: ["React", "Vite", "Node.js", "Express", "MySQL"] },
    { title: "Binary Academy Management System", description: "[PLACEHOLDER]", stack: ["React", "TypeScript", "Supabase", "Edge Functions"] },
    { title: "Binary Academy Orientation System", description: "[PLACEHOLDER]", stack: ["Next.js", "Supabase", "React Hook Form", "Zod", "Google Apps Script"] },
    { title: "Tele-Sales CRM", description: "[PLACEHOLDER]", stack: ["Vanilla JS", "Supabase Auth", "PostgreSQL", "RLS", "Realtime"] },
  ].map((project, sort_order) => ({ ...project, id: `default-${sort_order}`, github_url: "[GITHUB LINK]", demo_url: "[LIVE DEMO LINK]", status: "[PLACEHOLDER]", image_url: null, sort_order, visible: true })),
  research: {
    title: "Pediatric chest X-ray pneumonia classification with ResNet-18: Standard CE vs Class-Weighted CE",
    status_label: "Manuscript in preparation",
    dataset: "[PLACEHOLDER]",
    tools: [],
    takeaway: "Weighted loss raised specificity from 44.87% to 58.55% while keeping sensitivity above 99%.",
    metrics: [
      ["Accuracy", 79.01, 83.97], ["Precision", 75.05, 79.96], ["Sensitivity", 99.49, 99.23],
      ["Specificity", 44.87, 58.55], ["F1", 85.56, 88.56], ["AUC", 89.84, 91.08],
    ].map(([label, standard_value, weighted_value], sort_order) => ({ id: label, label, standard_value, weighted_value, sort_order })),
  },
  cpSettings: { current_rating: null, ghost_rating: null, goal_rating: 1200, total_solved: null, use_live_data: true },
  cpTopics: ["Arrays/Strings", "Hash Maps", "Binary Search", "Trees/BST", "BFS/DFS", "Dijkstra", "Kruskal/MST", "DSU", "Modular Arithmetic", "Number Theory"].map((topic, sort_order) => ({ id: topic, topic, solved_count: null, best_problem: "[N]", sort_order })),
  thinkCards: ["Approach", "Key insight", "Complexity"].map((problem_name, sort_order) => ({ id: problem_name, problem_name, topic: "[PLACEHOLDER]", approach: "[PLACEHOLDER]", insight: "[PLACEHOLDER]", complexity: "[PLACEHOLDER]", bug_fixed: "[PLACEHOLDER]", sort_order })),
  heatmapDays: [],
  teaching: { description: "HSC ICT coaching in Netrokona", tagline_1: "Concept বোঝো, Marks আসবেই.", tagline_2: "শিখো বুঝে, মুখস্থ নয়.", link: "https://binaryacademy.lovable.app/" },
  siteSettings: { section_order: ["Start", "Learn", "Build", "Research", "Compete", "Teach", "Finish"], hidden_sections: [], default_theme: "dark", accent_color: "#19D5F2", site_label: "A PERSONAL RUN / 2025", next_stop: "higher studies abroad" },
};

export default defaultContent;
