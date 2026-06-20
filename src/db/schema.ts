import { relations } from 'drizzle-orm';
import { pgTable, serial, text, integer, numeric, index, timestamp } from 'drizzle-orm/pg-core';

// 1. Roles table
export const roles = pgTable('roles', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(), // SuperAdmin, Admin, Manager, SalesRep
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const rolesRelations = relations(roles, ({ many }) => ({
  users: many(users),
}));

// 2. Users table (tied to Firebase Auth uid)
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  email: text('email').notNull().unique(),
  name: text('name'),
  roleId: integer('role_id').references(() => roles.id, { onDelete: 'restrict' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => [
  index('users_uid_idx').on(table.uid),
  index('users_role_id_idx').on(table.roleId),
]);

export const usersRelations = relations(users, ({ one, many }) => ({
  role: one(roles, {
    fields: [users.roleId],
    references: [roles.id],
  }),
  contacts: many(contacts),
  leads: many(leads),
  interactions: many(interactions),
}));

// 3. Contacts table
export const contacts = pgTable('contacts', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  phone: text('phone'),
  company: text('company'),
  ownerId: integer('owner_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => [
  index('contacts_email_idx').on(table.email),
  index('contacts_owner_id_idx').on(table.ownerId),
]);

export const contactsRelations = relations(contacts, ({ one, many }) => ({
  owner: one(users, {
    fields: [contacts.ownerId],
    references: [users.id],
  }),
  leads: many(leads),
  interactions: many(interactions),
}));

// 4. Leads table
export const leads = pgTable('leads', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  stage: text('stage').notNull(), // New, Contacted, Qualified, Proposal, Won, Lost
  score: integer('score').default(0).notNull(), // 0 to 100
  estimatedValue: numeric('estimated_value', { precision: 12, scale: 2 }).default('0.00').notNull(),
  status: text('status').default('Active').notNull(), // Active, Inactive
  contactId: integer('contact_id').references(() => contacts.id, { onDelete: 'cascade' }).notNull(),
  ownerId: integer('owner_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => [
  index('leads_stage_idx').on(table.stage),
  index('leads_contact_id_idx').on(table.contactId),
  index('leads_owner_id_idx').on(table.ownerId),
]);

export const leadsRelations = relations(leads, ({ one }) => ({
  contact: one(contacts, {
    fields: [leads.contactId],
    references: [contacts.id],
  }),
  owner: one(users, {
    fields: [leads.ownerId],
    references: [users.id],
  }),
}));

// 5. Interactions table
export const interactions = pgTable('interactions', {
  id: serial('id').primaryKey(),
  contactId: integer('contact_id').references(() => contacts.id, { onDelete: 'cascade' }).notNull(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  type: text('type').notNull(), // Call, Email, Meeting, Note
  notes: text('notes').notNull(),
  interactionDate: timestamp('interaction_date').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => [
  index('interactions_contact_id_idx').on(table.contactId),
  index('interactions_user_id_idx').on(table.userId),
]);

export const interactionsRelations = relations(interactions, ({ one }) => ({
  contact: one(contacts, {
    fields: [interactions.contactId],
    references: [contacts.id],
  }),
  user: one(users, {
    fields: [interactions.userId],
    references: [users.id],
  }),
}));
