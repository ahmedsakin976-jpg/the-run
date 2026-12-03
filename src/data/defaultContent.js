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
    { title: "Educational Institution Management and Analytics", description: "A full-stack project focused on educational institution management and data analysis, built with React, Express and MySQL.", stack: ["React", "Vite", "Node.js", "Express", "MySQL"] },
    { title: "Binary Academy Management System", description: "An academy management application built with React and TypeScript, backed by Supabase and server-side Edge Functions.", stack: ["React", "TypeScript", "Supabase", "Edge Functions"] },
    { title: "Binary Academy Orientation System", description: "An orientation workflow built with Next.js, validated forms and Supabase, with Google Apps Script integration.", stack: ["Next.js", "Supabase", "React Hook Form", "Zod", "Google Apps Script"] },
    { title: "Tele-Sales CRM", description: "A customer relationship management project for tele-sales workflows, using PostgreSQL, Supabase authentication, row-level security and realtime updates.", stack: ["Vanilla JS", "Supabase Auth", "PostgreSQL", "RLS", "Realtime"] },
  ].map((project, sort_order) => ({ ...project, id: `default-${sort_order}`, github_url: null, demo_url: null, status: "Selected project", image_url: null, sort_order, visible: true })),
  research: {
    title: "Pediatric chest X-ray pneumonia classification with ResNet-18: Standard CE vs Class-Weighted CE",
    status_label: "Manuscript in preparation",
    dataset: "Pediatric chest X-ray images for pneumonia classification; dataset source and split details are not yet published.",
    tools: [],
    takeaway: "Weighted loss raised specificity from 44.87% to 58.55% while keeping sensitivity above 99%.",
    metrics: [
      ["Accuracy", 79.01, 83.97], ["Precision", 75.05, 79.96], ["Sensitivity", 99.49, 99.23],
      ["Specificity", 44.87, 58.55], ["F1", 85.56, 88.56], ["AUC", 89.84, 91.08],
    ].map(([label, standard_value, weighted_value], sort_order) => ({ id: label, label, standard_value, weighted_value, sort_order })),
  },
  cpSettings: { current_rating: null, ghost_rating: null, goal_rating: 1200, total_solved: null, use_live_data: true },
  cpTopics: ["Arrays/Strings", "Hash Maps", "Binary Search", "Trees/BST", "BFS/DFS", "Dijkstra", "Kruskal/MST", "DSU", "Modular Arithmetic", "Number Theory"].map((topic, sort_order) => ({ id: topic, topic, solved_count: null, best_problem: null, sort_order })),
  thinkCards: [{"problem_name":"Finding a target in sorted data","topic":"Worked example · Binary search","approach":"Compare the middle value with the target and discard the half that cannot contain it.","insight":"The sorted order makes each comparison eliminate half of the remaining search space.","complexity":"O(log n) time · O(1) extra space","bug_fixed":"Check inclusive bounds and update mid + 1 or mid - 1 to avoid an infinite loop."},{"problem_name":"Shortest path in an unweighted graph","topic":"Worked example · BFS","approach":"Explore vertices with a queue, recording each distance when the vertex is first discovered.","insight":"Breadth-first layers correspond to the number of edges from the starting vertex.","complexity":"O(V + E) time · O(V) extra space","bug_fixed":"Mark vertices visited when enqueuing, not when dequeuing, to avoid repeated work."},{"problem_name":"Counting repeated values","topic":"Worked example · Hash maps","approach":"Scan the sequence once and store a frequency count for each distinct value.","insight":"A frequency table turns repeated scans into direct lookups.","complexity":"O(n) expected time · O(k) extra space for k distinct values","bug_fixed":"Initialize unseen keys to zero and check whether the task counts values or pairs."}].map((card, sort_order) => ({ ...card, id: `example-${sort_order}`, sort_order })),
  heatmapDays: [],
  teaching: { description: "HSC ICT coaching in Netrokona", tagline_1: "Concept বোঝো, Marks আসবেই.", tagline_2: "শিখো বুঝে, মুখস্থ নয়.", link: "https://binaryacademy.lovable.app/" },
  siteSettings: { section_order: ["Start", "Learn", "Build", "Research", "Compete", "Teach", "Finish"], hidden_sections: [], default_theme: "dark", accent_color: "#19D5F2", site_label: "A PERSONAL RUN / 2025", next_stop: "higher studies abroad" },
};

export default defaultContent;
