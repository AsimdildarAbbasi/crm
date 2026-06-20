import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { db } from "./src/db/index.ts";
import { users, roles, contacts, leads, interactions } from "./src/db/schema.ts";
import { requireAuth, checkRole, AuthRequest } from "./src/middleware/auth.ts";
import { eq, and, asc, desc, sql } from "drizzle-orm";

const app = express();
const PORT = 3000;

app.use(express.json());

// --- SEED SECTOR (Ensures some demo data is always populated) ---
app.post("/api/admin/seed", requireAuth, checkRole(["Admin", "Manager", "SuperAdmin"]), async (req: AuthRequest, res) => {
  try {
    // 1. Check if mock contacts exists, else create
    const existingContacts = await db.select({ id: contacts.id }).from(contacts).limit(1);
    if (existingContacts.length === 0) {
      // Add standard demo contacts
      const demoContacts = await db.insert(contacts).values([
        { name: "Sarah Jenkins", email: "sarah.j@enterprise-tech.com", phone: "+1 (555) 234-5678", company: "Enterprise Tech Corp", ownerId: req.user!.dbId },
        { name: "David Chen", email: "david.chen@innovate.co", phone: "+1 (555) 876-5432", company: "Innovate Labs", ownerId: req.user!.dbId },
        { name: "Elena Rostova", email: "elena@apex-sales.io", phone: "+33 6 1234 5678", company: "Apex Sales Solutions", ownerId: req.user!.dbId },
        { name: "Marcus Thompson", email: "thompson@beacon-finance.com", phone: "+1 (555) 901-2345", company: "Beacon Finance group", ownerId: req.user!.dbId },
        { name: "Reiko Tanaka", email: "tanaka@kyoto-robotics.co.jp", phone: "+81 90 1234 5678", company: "Kyoto Robotics Ltd", ownerId: req.user!.dbId }
      ]).returning();

      // 2. Add some Leads matching these contacts
      await db.insert(leads).values([
        { title: "Enterprise Database Migration", stage: "Proposal", score: 85, estimatedValue: "125000.00", status: "Active", contactId: demoContacts[0].id, ownerId: req.user!.dbId },
        { title: "SaaS Platform Pilot Program", stage: "Contacted", score: 45, estimatedValue: "18000.00", status: "Active", contactId: demoContacts[1].id, ownerId: req.user!.dbId },
        { title: "Global CRM Custom Integration", stage: "Qualified", score: 75, estimatedValue: "65000.00", status: "Active", contactId: demoContacts[2].id, ownerId: req.user!.dbId },
        { title: "Financial Advisory Platform Deal", stage: "Won", score: 95, estimatedValue: "95000.00", status: "Active", contactId: demoContacts[3].id, ownerId: req.user!.dbId },
        { title: "Autonomous Facility Robotics License", stage: "Lost", score: 20, estimatedValue: "340000.00", status: "Active", contactId: demoContacts[4].id, ownerId: req.user!.dbId }
      ]);

      // 3. Add Some interactions
      await db.insert(interactions).values([
        { contactId: demoContacts[0].id, userId: req.user!.dbId, type: "Meeting", notes: "Presented custom enterprise cloud database migration model. Executive board was highly receptive. Requested RFP/Proposal." },
        { contactId: demoContacts[1].id, userId: req.user!.dbId, type: "Call", notes: "Introductory discovery call. Customer is searching for a custom lead automation tool with strict RBAC controls." }
      ]);

      return res.json({ success: true, message: "Database successfully seeded with elegant enterprise CRM data!" });
    }

    res.json({ success: true, message: "Database is already seeded with active CRM accounts." });
  } catch (err: any) {
    console.error("Failed to seed database:", err);
    res.status(500).json({ error: "Failed to seed demo datasets. " + err.message });
  }
});

// --- USER MANAGEMENT ENDPOINTS ---

// GET /api/users - Get all registry users (useful for assignee dropdown)
app.get("/api/users", requireAuth, async (req: AuthRequest, res) => {
  try {
    const list = await db.select({
      id: users.id,
      email: users.email,
      name: users.name,
      roleId: users.roleId,
      roleName: roles.name,
      createdAt: users.createdAt,
    })
    .from(users)
    .leftJoin(roles, eq(users.roleId, roles.id))
    .orderBy(asc(users.name));

    res.json(list);
  } catch (error: any) {
    console.error("Drizzle failed fetching users:", error);
    res.status(500).json({ error: "Database error retrieving registry workspace users." });
  }
});

// POST /api/users/profile - Returns current verified DB profile
app.get("/api/users/profile", requireAuth, async (req: AuthRequest, res) => {
  try {
    res.json({
      dbId: req.user?.dbId,
      dbRole: req.user?.dbRole,
      dbName: req.user?.dbName,
      email: req.user?.email,
      uid: req.user?.uid,
    });
  } catch (error: any) {
    res.status(500).json({ error: "Failed fetching user authentication payload." });
  }
});

// PUT /api/users/:id/role - Admin-only role update
app.put("/api/users/:id/role", requireAuth, checkRole(["Admin", "SuperAdmin"]), async (req: AuthRequest, res) => {
  try {
    const targetUserId = parseInt(req.params.id);
    const { roleId } = req.body;

    if (!roleId) {
      return res.status(400).json({ error: "Missing new roleId parameter." });
    }

    await db.update(users)
      .set({ roleId: parseInt(roleId), updatedAt: new Date() })
      .where(eq(users.id, targetUserId));

    res.json({ success: true, message: "User workspace role altered successfully!" });
  } catch (error: any) {
    console.error("Drizzle update role error:", error);
    res.status(500).json({ error: "Failed updating role specifications." });
  }
});


// --- CONTACTS CRUD ENDPOINTS ---

// GET /api/contacts - Full list of contacts
app.get("/api/contacts", requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = req.user!;
    const conditions = [];

    // Filter by own contacts if SalesRep
    if (user.dbRole === "SalesRep") {
      conditions.push(eq(contacts.ownerId, user.dbId));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const list = await db.select()
      .from(contacts)
      .where(whereClause)
      .orderBy(desc(contacts.createdAt));

    res.json(list);
  } catch (error) {
    console.error("Drizzle contacts query failed:", error);
    res.status(500).json({ error: "Failed to retrieve contacts list from server." });
  }
});

// POST /api/contacts - Create contact
app.post("/api/contacts", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { name, email, phone, company } = req.body;
    if (!name || !email) {
      return res.status(400).json({ error: "Name and Email are mandatory." });
    }

    const newContact = await db.insert(contacts)
      .values({
        name,
        email,
        phone: phone || null,
        company: company || null,
        ownerId: req.user!.dbId,
      })
      .returning();

    res.status(201).json(newContact[0]);
  } catch (error) {
    console.error("Failed creating contact:", error);
    res.status(500).json({ error: "Could not create new corporate contact profile." });
  }
});

// PUT /api/contacts/:id - Update contact
app.put("/api/contacts/:id", requireAuth, async (req: AuthRequest, res) => {
  try {
    const contactId = parseInt(req.params.id);
    const { name, email, phone, company, ownerId } = req.body;

    const existing = await db.select().from(contacts).where(eq(contacts.id, contactId)).limit(1).then(r => r[0]);
    if (!existing) {
      return res.status(404).json({ error: "Contact profile not found." });
    }

    // SalesRep only allows modifying own contacts
    if (req.user!.dbRole === "SalesRep" && existing.ownerId !== req.user!.dbId) {
      return res.status(403).json({ error: "Forbidden: You are not authorized to edit this contact's information." });
    }

    const updated = await db.update(contacts)
      .set({
        name: name !== undefined ? name : existing.name,
        email: email !== undefined ? email : existing.email,
        phone: phone !== undefined ? phone : existing.phone,
        company: company !== undefined ? company : existing.company,
        ownerId: ownerId !== undefined ? ownerId : existing.ownerId,
        updatedAt: new Date(),
      })
      .where(eq(contacts.id, contactId))
      .returning();

    res.json(updated[0]);
  } catch (error) {
    console.error("Failed modifying contact:", error);
    res.status(500).json({ error: "Database failed modifying corporate contact details." });
  }
});

// DELETE /api/contacts/:id - Delete contact
app.delete("/api/contacts/:id", requireAuth, async (req: AuthRequest, res) => {
  try {
    const contactId = parseInt(req.params.id);
    const existing = await db.select().from(contacts).where(eq(contacts.id, contactId)).limit(1).then(r => r[0]);
    if (!existing) {
      return res.status(404).json({ error: "Contact not found." });
    }

    if (req.user!.dbRole === "SalesRep" && existing.ownerId !== req.user!.dbId) {
      return res.status(403).json({ error: "Forbidden: You are not authorized to delete this corporate contact." });
    }

    await db.delete(contacts).where(eq(contacts.id, contactId));
    res.json({ success: true, message: "Corporate contact profile and all linked leads/interactions deleted." });
  } catch (error) {
    console.error("Failed removing contact:", error);
    res.status(500).json({ error: "Unable to complete contact deletion request." });
  }
});


// --- LEADS CRM CRUD ENDPOINTS ---

// GET /api/leads - Paginated, filtered, sorted leads
app.get("/api/leads", requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = req.user!;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 30;
    const offset = (page - 1) * limit;

    const stage = req.query.stage as string;
    const search = req.query.search as string;
    const sortBy = (req.query.sortBy as string) || "createdAt";
    const sortOrder = (req.query.sortOrder as string) === "asc" ? "asc" : "desc";

    const conditions = [];

    if (stage && stage !== "All") {
      conditions.push(eq(leads.stage, stage));
    }

    if (search) {
      conditions.push(sql`(${leads.title} ILIKE ${'%' + search + '%'} OR ${contacts.name} ILIKE ${'%' + search + '%'} OR ${contacts.company} ILIKE ${'%' + search + '%'})`);
    }

    // SalesRep only sees their own leads
    if (user.dbRole === "SalesRep") {
      conditions.push(eq(leads.ownerId, user.dbId));
    } else if (req.query.ownerId && req.query.ownerId !== "All") {
      conditions.push(eq(leads.ownerId, parseInt(req.query.ownerId as string)));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    // Resolve column to sort dynamically
    let sortColumnExpression = desc(leads.createdAt);
    if (sortBy === "createdAt") {
      sortColumnExpression = sortOrder === "asc" ? asc(leads.createdAt) : desc(leads.createdAt);
    } else if (sortBy === "score") {
      sortColumnExpression = sortOrder === "asc" ? asc(leads.score) : desc(leads.score);
    } else if (sortBy === "estimatedValue") {
      sortColumnExpression = sortOrder === "asc" ? asc(leads.estimatedValue) : desc(leads.estimatedValue);
    } else if (sortBy === "title") {
      sortColumnExpression = sortOrder === "asc" ? asc(leads.title) : desc(leads.title);
    }

    const responseLeads = await db.select({
      id: leads.id,
      title: leads.title,
      stage: leads.stage,
      score: leads.score,
      estimatedValue: leads.estimatedValue,
      status: leads.status,
      contactId: leads.contactId,
      ownerId: leads.ownerId,
      createdAt: leads.createdAt,
      updatedAt: leads.updatedAt,
      contact: {
        id: contacts.id,
        name: contacts.name,
        email: contacts.email,
        company: contacts.company,
        phone: contacts.phone,
      },
      owner: {
        id: users.id,
        name: users.name,
        email: users.email,
      }
    })
    .from(leads)
    .innerJoin(contacts, eq(leads.contactId, contacts.id))
    .leftJoin(users, eq(leads.ownerId, users.id))
    .where(whereClause)
    .orderBy(sortColumnExpression)
    .limit(limit)
    .offset(offset);

    // Count
    let totalCount = 0;
    if (conditions.length > 0) {
      const counts = await db.select({ count: sql<number>`count(*)` })
        .from(leads)
        .innerJoin(contacts, eq(leads.contactId, contacts.id))
        .where(whereClause);
      totalCount = Number(counts[0]?.count || 0);
    } else {
      const counts = await db.select({ count: sql<number>`count(*)` }).from(leads);
      totalCount = Number(counts[0]?.count || 0);
    }

    res.json({
      data: responseLeads,
      pagination: {
        page,
        limit,
        total: totalCount,
        pages: Math.ceil(totalCount / limit),
      }
    });

  } catch (error) {
    console.error("GET /api/leads failed:", error);
    res.status(500).json({ error: "Server failed to fetch pipeline leads matching queries." });
  }
});

// POST /api/leads - Create lead
app.post("/api/leads", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { title, contactId, stage, score, estimatedValue, ownerId } = req.body;

    if (!title || !contactId || !stage) {
      return res.status(400).json({ error: "Missing required fields: Title, associated Contact, and Stage." });
    }

    // Verify contact exists
    const contactObj = await db.select().from(contacts).where(eq(contacts.id, parseInt(contactId))).limit(1).then(r => r[0]);
    if (!contactObj) {
      return res.status(404).json({ error: "The associated corporate contact could not be found." });
    }

    const newLead = await db.insert(leads)
      .values({
        title,
        contactId: parseInt(contactId),
        stage,
        score: score !== undefined ? parseInt(score) : 50,
        estimatedValue: estimatedValue || "0.00",
        status: "Active",
        ownerId: ownerId ? parseInt(ownerId) : req.user!.dbId,
      })
      .returning();

    res.status(201).json(newLead[0]);
  } catch (error: any) {
    console.error("Drizzle lead creation failed:", error);
    res.status(500).json({ error: "Database failed saving new sales pipeline lead details." });
  }
});

// PUT /api/leads/:id - Update lead
app.put("/api/leads/:id", requireAuth, async (req: AuthRequest, res) => {
  try {
    const leadId = parseInt(req.params.id);
    const { title, contactId, stage, score, estimatedValue, status, ownerId } = req.body;

    const existing = await db.select().from(leads).where(eq(leads.id, leadId)).limit(1).then(r => r[0]);
    if (!existing) {
      return res.status(404).json({ error: "Lead profile not found." });
    }

    // SalesRep authentication check
    if (req.user!.dbRole === "SalesRep" && existing.ownerId !== req.user!.dbId) {
      return res.status(403).json({ error: "Forbidden: You are not authorized to edit this pipeline lead." });
    }

    const updated = await db.update(leads)
      .set({
        title: title !== undefined ? title : existing.title,
        contactId: contactId !== undefined ? parseInt(contactId) : existing.contactId,
        stage: stage !== undefined ? stage : existing.stage,
        score: score !== undefined ? parseInt(score) : existing.score,
        estimatedValue: estimatedValue !== undefined ? estimatedValue : existing.estimatedValue,
        status: status !== undefined ? status : existing.status,
        ownerId: ownerId !== undefined ? (ownerId === null ? null : parseInt(ownerId)) : existing.ownerId,
        updatedAt: new Date(),
      })
      .where(eq(leads.id, leadId))
      .returning();

    res.json(updated[0]);
  } catch (error: any) {
    console.error("Drizzle modify lead failed:", error);
    res.status(500).json({ error: "Unable to update sales lead pipeline details." });
  }
});

// DELETE /api/leads/:id - Delete lead
app.delete("/api/leads/:id", requireAuth, async (req: AuthRequest, res) => {
  try {
    const leadId = parseInt(req.params.id);
    const existing = await db.select().from(leads).where(eq(leads.id, leadId)).limit(1).then(r => r[0]);
    if (!existing) {
      return res.status(404).json({ error: "Target CRM lead not found." });
    }

    if (req.user!.dbRole === "SalesRep" && existing.ownerId !== req.user!.dbId) {
      return res.status(403).json({ error: "Forbidden: You do not have permission to delete this pipeline file." });
    }

    await db.delete(leads).where(eq(leads.id, leadId));
    res.json({ success: true, message: "Sales pipeline lead successfully removed from CRM system." });
  } catch (error: any) {
    console.error("Drizzle delete lead failed:", error);
    res.status(500).json({ error: "Database fail: cannot delete CRM lead record." });
  }
});


// --- INTERACTIONS HISTORIES ENDPOINTS ---

// GET /api/interactions - List interactions
app.get("/api/interactions", requireAuth, async (req: AuthRequest, res) => {
  try {
    const contactId = req.query.contactId ? parseInt(req.query.contactId as string) : undefined;
    
    const conditions = [];
    if (contactId) {
      conditions.push(eq(interactions.contactId, contactId));
    }

    // Role-based restrict: SalesRep is locked to contacts they own
    if (req.user!.dbRole === "SalesRep") {
      const ownedContacts = await db.select({ id: contacts.id })
        .from(contacts)
        .where(eq(contacts.ownerId, req.user!.dbId));
      const ids = ownedContacts.map(c => c.id);
      if (ids.length === 0) {
        return res.json([]);
      }
      conditions.push(sql`${interactions.contactId} IN (${sql.join(ids, sql`, `)})`);
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const list = await db.select({
      id: interactions.id,
      contactId: interactions.contactId,
      userId: interactions.userId,
      type: interactions.type,
      notes: interactions.notes,
      interactionDate: interactions.interactionDate,
      createdAt: interactions.createdAt,
      userName: users.name,
      contactName: contacts.name,
    })
    .from(interactions)
    .innerJoin(users, eq(interactions.userId, users.id))
    .innerJoin(contacts, eq(interactions.contactId, contacts.id))
    .where(whereClause)
    .orderBy(desc(interactions.interactionDate));

    res.json(list);
  } catch (error: any) {
    console.error("Failed to query interactions:", error);
    res.status(500).json({ error: "Could not fetch CRM interactions log." });
  }
});

// POST /api/interactions - Create interaction entry
app.post("/api/interactions", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { contactId, type, notes } = req.body;
    if (!contactId || !type || !notes) {
      return res.status(400).json({ error: "Contact, Type, and Notes are mandatory parameters." });
    }

    // Verify contact owned
    const contactObj = await db.select().from(contacts).where(eq(contacts.id, parseInt(contactId))).limit(1).then(r => r[0]);
    if (!contactObj) {
      return res.status(404).json({ error: "Corporate client contact details not found." });
    }

    if (req.user!.dbRole === "SalesRep" && contactObj.ownerId !== req.user!.dbId) {
      return res.status(403).json({ error: "Forbidden: You are not authorized to log activities on this client contact." });
    }

    const saved = await db.insert(interactions)
      .values({
        contactId: parseInt(contactId),
        userId: req.user!.dbId,
        type,
        notes,
        interactionDate: new Date(),
      })
      .returning();

    res.status(201).json(saved[0]);
  } catch (error: any) {
    console.error("Drizzle interaction append failed:", error);
    res.status(500).json({ error: "Internal error recording interaction event details." });
  }
});


// --- ANALYTICS Aggregated Report Dashboard ---

app.get("/api/analytics", requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = req.user!;
    const conditions = [];

    // Filter pipeline by User if CRM SalesRep
    if (user.dbRole === "SalesRep") {
      conditions.push(eq(leads.ownerId, user.dbId));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    // 1. Core Leads Stats
    const activeLeadsCountResult = await db.select({ count: sql<number>`count(*)` })
      .from(leads)
      .where(whereClause);
    const activeLeadsCount = Number(activeLeadsCountResult[0]?.count || 0);

    // 2. Won Revenue vs Lost revenue
    const aggregateRevenue = await db.select({
      stage: leads.stage,
      totalValue: sql<string>`sum(cast(${leads.estimatedValue} as numeric))`,
      count: sql<number>`count(*)`
    })
    .from(leads)
    .where(whereClause)
    .groupBy(leads.stage);

    let totalRevenue = 0.00;
    let wonCount = 0;
    let lostCount = 0;
    let pipelineVelocity = 0.00;

    const stagesSummary: Record<string, { value: number; count: number }> = {
      New: { value: 0, count: 0 },
      Contacted: { value: 0, count: 0 },
      Qualified: { value: 0, count: 0 },
      Proposal: { value: 0, count: 0 },
      Won: { value: 0, count: 0 },
      Lost: { value: 0, count: 0 },
    };

    aggregateRevenue.forEach((row) => {
      const valueNum = parseFloat(row.totalValue || "0.00");
      const countNum = Number(row.count);

      if (stagesSummary[row.stage]) {
        stagesSummary[row.stage] = { value: valueNum, count: countNum };
      }

      if (row.stage === "Won") {
        totalRevenue = valueNum;
        wonCount = countNum;
      } else if (row.stage === "Lost") {
        lostCount = countNum;
      } else {
        // Pipeline velocity is the total value of active/prospective opportunities
        pipelineVelocity += valueNum;
      }
    });

    // 3. Win rate = Won / (Won + Lost)
    const combinedCompletedDealCount = wonCount + lostCount;
    const winRate = combinedCompletedDealCount > 0 ? Math.round((wonCount / combinedCompletedDealCount) * 100) : 0;

    // 4. Hot pipeline prospects (Top 5 leads by score and value)
    const hotLeads = await db.select({
      id: leads.id,
      title: leads.title,
      score: leads.score,
      estimatedValue: leads.estimatedValue,
      stage: leads.stage,
      contactName: contacts.name,
    })
    .from(leads)
    .innerJoin(contacts, eq(leads.contactId, contacts.id))
    .where(whereClause)
    .orderBy(desc(leads.score), desc(leads.estimatedValue))
    .limit(5);

    // 5. Monthly transaction trajectory (mocking simple dates by parsing leads)
    const monthlyData = [
      { month: "Jan", revenue: Math.round(totalRevenue * 0.25), pipeline: Math.round(pipelineVelocity * 0.4) },
      { month: "Feb", revenue: Math.round(totalRevenue * 0.4), pipeline: Math.round(pipelineVelocity * 0.5) },
      { month: "Mar", revenue: Math.round(totalRevenue * 0.55), pipeline: Math.round(pipelineVelocity * 0.6) },
      { month: "Apr", revenue: Math.round(totalRevenue * 0.75), pipeline: Math.round(pipelineVelocity * 0.8) },
      { month: "May", revenue: Math.round(totalRevenue * 0.9), pipeline: Math.round(pipelineVelocity * 0.9) },
      { month: "Jun", revenue: Math.round(totalRevenue), pipeline: Math.round(pipelineVelocity) },
    ];

    res.json({
      totalRevenue,
      winRate,
      activeLeadsCount,
      pipelineVelocity,
      stagesSummary,
      hotLeads,
      monthlyData,
    });

  } catch (error: any) {
    console.error("Aggregation analytics build failed:", error);
    res.status(500).json({ error: "Failed to compile complex CRM analytical metrics. " + error.message });
  }
});


// --- INTEGRATING VITE MIDDLEWARE ---

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Enterprise CRM Portal Server executing on http://0.0.0.0:${PORT}`);
  });
}

startServer();
