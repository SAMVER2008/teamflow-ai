import { Router, type IRouter } from "express";
import {
  AssignSmartAssignmentBody,
  GetAssignmentCandidatesResponse,
  GetAssignmentDashboardResponse,
  GetSmartAssignmentTaskResponse,
} from "@workspace/api-zod";

type CandidateSeed = {
  id: string;
  name: string;
  initials: string;
  role: string;
  skills: string[];
  currentWorkloadHours: number;
  capacityHours: number;
  availability: number;
};

const task = {
  id: "task-payment-api",
  title: "Build Payment API",
  priority: "HIGH",
  deadlineHours: 9,
  estimatedEffortHours: 5,
  ownerId: null as string | null,
  ownerName: null as string | null,
  risk: "MEDIUM",
};

const candidates: CandidateSeed[] = [
  {
    id: "rahul",
    name: "Rahul",
    initials: "RK",
    role: "Backend Engineer",
    skills: ["payments", "node.js", "apis", "security"],
    currentWorkloadHours: 18,
    capacityHours: 32,
    availability: 94,
  },
  {
    id: "sarah",
    name: "Sarah",
    initials: "SM",
    role: "Platform Engineer",
    skills: ["node.js", "apis", "infrastructure"],
    currentWorkloadHours: 24,
    capacityHours: 32,
    availability: 71,
  },
  {
    id: "marcus",
    name: "Marcus",
    initials: "MJ",
    role: "Frontend Engineer",
    skills: ["react", "typescript", "apis"],
    currentWorkloadHours: 31,
    capacityHours: 32,
    availability: 38,
  },
];

let lastAction: string | null = null;

function rankCandidates() {
  return candidates
    .map((candidate) => {
      const skillMatch =
        candidate.skills.includes("payments") && candidate.skills.includes("security")
          ? 98
          : candidate.skills.includes("apis")
            ? 84
            : 58;
      const projectedWorkloadHours =
        candidate.currentWorkloadHours + task.estimatedEffortHours;
      const workloadBalance = Math.max(
        0,
        Math.round(100 - (candidate.currentWorkloadHours / candidate.capacityHours) * 100),
      );
      const deadlineSafety = Math.max(
        0,
        Math.min(
          100,
          Math.round(candidate.availability * 0.55 + workloadBalance * 0.45),
        ),
      );
      const recommendationScore = Math.round(
        skillMatch * 0.35 +
          candidate.availability * 0.25 +
          workloadBalance * 0.2 +
          deadlineSafety * 0.2,
      );
      const overloaded = projectedWorkloadHours > candidate.capacityHours;
      const strengths = [
        skillMatch >= 90 ? "Payment systems expertise" : "API delivery experience",
        candidate.availability >= 80 ? "Available this sprint" : "Familiar with the platform",
      ];
      const warnings = overloaded
        ? [`Projected at ${projectedWorkloadHours}h, above ${candidate.capacityHours}h capacity`]
        : candidate.currentWorkloadHours / candidate.capacityHours > 0.75
          ? ["High current workload"]
          : [];
      const explanation =
        candidate.id === "rahul"
          ? `Rahul is the strongest fit because his payment and security experience reduce implementation risk while ${candidate.availability}% availability keeps the 9-hour deadline safe.`
          : overloaded
            ? `${candidate.name} has relevant experience, but adding this task would push projected workload beyond healthy capacity.`
            : `${candidate.name} can deliver the API, though another candidate has a stronger combination of domain expertise and deadline safety.`;

      return {
        id: candidate.id,
        name: candidate.name,
        initials: candidate.initials,
        role: candidate.role,
        recommendationScore,
        skillMatch,
        availability: candidate.availability,
        workloadBalance,
        deadlineSafety,
        currentWorkloadHours: candidate.currentWorkloadHours,
        projectedWorkloadHours,
        capacityHours: candidate.capacityHours,
        status: overloaded ? "OVERLOAD" : candidate.id === "rahul" ? "RECOMMENDED" : "ALTERNATIVE",
        explanation,
        strengths,
        warnings,
      };
    })
    .sort((a, b) => b.recommendationScore - a.recommendationScore);
}

function dashboard() {
  const assigned = task.ownerId ? 1 : 0;
  const totalCapacity = candidates.reduce((sum, candidate) => sum + candidate.capacityHours, 0);
  const totalLoad = candidates.reduce((sum, candidate) => sum + candidate.currentWorkloadHours, 0);
  const atRisk = rankCandidates().filter((candidate) => candidate.status === "OVERLOAD").length;
  return {
    activeTasks: 12 - assigned,
    assignedTasks: 9 + assigned,
    atRiskTasks: atRisk + (task.risk === "HIGH" ? 1 : 0),
    teamCapacityPercent: Math.round(((totalCapacity - totalLoad) / totalCapacity) * 100),
    workloadChangeHours: assigned ? task.estimatedEffortHours : 0,
    lastAction,
  };
}

const router: IRouter = Router();

router.get("/smart-assignment/task", (_req, res) => {
  res.json(GetSmartAssignmentTaskResponse.parse(task));
});

router.get("/smart-assignment/candidates", (_req, res) => {
  res.json(GetAssignmentCandidatesResponse.parse(rankCandidates()));
});

router.get("/smart-assignment/dashboard", (_req, res) => {
  res.json(GetAssignmentDashboardResponse.parse(dashboard()));
});

router.post("/smart-assignment/assign", (req, res) => {
  const input = AssignSmartAssignmentBody.safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ error: "A candidateId is required." });
    return;
  }

  const candidate = rankCandidates().find((item) => item.id === input.data.candidateId);
  if (!candidate) {
    res.status(404).json({ error: "Candidate not found." });
    return;
  }
  if (candidate.status === "OVERLOAD") {
    res.status(409).json({ error: "This candidate would exceed healthy workload capacity." });
    return;
  }

  task.ownerId = candidate.id;
  task.ownerName = candidate.name;
  task.risk = candidate.deadlineSafety >= 80 ? "LOW" : "MEDIUM";
  lastAction = `Assigned ${task.title} to ${candidate.name}`;

  res.json({
    task: GetSmartAssignmentTaskResponse.parse(task),
    candidate: GetAssignmentCandidatesResponse.parse(rankCandidates()).find(
      (item) => item.id === candidate.id,
    ),
    dashboard: GetAssignmentDashboardResponse.parse(dashboard()),
    message: `${task.title} is now assigned to ${candidate.name}.`,
  });
});

export default router;