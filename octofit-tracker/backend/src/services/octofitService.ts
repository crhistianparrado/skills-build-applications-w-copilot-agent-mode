import { Types } from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function isValidObjectId(value: unknown): value is string {
  return typeof value === 'string' && Types.ObjectId.isValid(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  const body = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const userId = body.userId;
  const teamId = body.teamId;
  const type = typeof body.type === 'string' ? body.type.trim() : '';
  const minutes = Number(body.minutes);

  if (!isValidObjectId(userId) || !isValidObjectId(teamId)) {
    throw httpError(400, 'userId and teamId must be valid IDs');
  }
  if (!type || !Number.isFinite(minutes) || minutes <= 0) {
    throw httpError(400, 'type and positive minutes are required');
  }

  const [userDoc, teamDoc] = await Promise.all([
    User.findById(userId).lean(),
    Team.findById(teamId).lean(),
  ]);

  if (!userDoc || !teamDoc) {
    throw httpError(404, 'Referenced user or team was not found');
  }

  const points = Math.max(1, Math.round(minutes));
  const occurredAt = body.occurredAt ? new Date(String(body.occurredAt)) : new Date();
  if (Number.isNaN(occurredAt.getTime())) {
    throw httpError(400, 'Invalid occurredAt date');
  }

  const created = await Activity.create({
    user: userDoc._id,
    team: teamDoc._id,
    type,
    minutes,
    points,
    occurredAt,
  });

  return created.toObject();
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  const body = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const mascot = typeof body.mascot === 'string' ? body.mascot.trim() : '';

  if (!name) {
    throw httpError(400, 'Team name is required');
  }
  if (!mascot) {
    throw httpError(400, 'Team mascot is required');
  }

  const rawMembers = Array.isArray(body.members) ? body.members : [];
  const members: Types.ObjectId[] = [];

  for (const member of rawMembers) {
    const id = typeof member === 'string' ? member : (member as { _id?: string })?._id;
    if (!isValidObjectId(id)) {
      throw httpError(400, 'Invalid member ID');
    }
    members.push(new Types.ObjectId(id));
  }

  const created = await Team.create({
    name,
    mascot,
    members,
  });

  return created.toObject();
}

export async function getLeaderboard() {
  const [teams, activities] = await Promise.all([
    Team.find().lean(),
    Activity.find().lean(),
  ]);

  const pointsByTeam = new Map<string, number>();
  for (const activity of activities) {
    const teamKey = String(activity.team);
    const current = pointsByTeam.get(teamKey) ?? 0;
    pointsByTeam.set(teamKey, current + (Number(activity.points) || 0));
  }

  return teams
    .map((team) => ({
      teamId: String(team._id),
      teamName: team.name,
      totalPoints: pointsByTeam.get(String(team._id)) ?? 0,
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((entry, index) => ({
      ...entry,
      rank: index + 1,
    }));
}

export async function suggestWorkouts(userEmail: string) {
  const normalizedEmail = decodeURIComponent(userEmail).trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).lean();
  if (!user) {
    throw httpError(404, 'User not found');
  }

  const [activities, workouts] = await Promise.all([
    Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(10).lean(),
    Workout.find().lean(),
  ]);

  const recentTypes = activities.map((item) => String(item.type || '').toLowerCase());
  const goal = String(user.fitnessGoal || '').toLowerCase();

  const focus =
    goal.includes('endurance') || recentTypes.some((t) => t.includes('run') || t.includes('interval'))
      ? 'endurance'
      : goal || 'activity';

  const reason = `Recommended based on recent activity and ${focus} focus for running and endurance progress.`;

  const matchingWorkouts = workouts.filter(
    (w) => String(w.focus || '').toLowerCase() === focus.toLowerCase()
  );

  const baseList = matchingWorkouts.length > 0 ? matchingWorkouts : workouts;

  return baseList.map((workout, idx) => ({
    ...workout,
    reason: idx === 0 ? reason : `Aligned with ${workout.focus} training and recent activity.`,
  }));
}

export { User };
