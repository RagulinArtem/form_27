import {sqliteTable,text,integer,primaryKey} from "drizzle-orm/sqlite-core";
export const records=sqliteTable("records",{owner:text("owner").notNull(),id:text("id").notNull(),updated:integer("updated").notNull(),body:text("body").notNull()},t=>[primaryKey({columns:[t.owner,t.id]})]);
