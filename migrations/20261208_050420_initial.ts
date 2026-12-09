import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-vercel-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_question_blocks_play_mode" AS ENUM('inOrder', 'shuffle');
  CREATE TYPE "public"."enum_game_sessions_status" AS ENUM('live', 'ended');
  CREATE TABLE "game_shows_blocks_question_block" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"block_id" integer NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "game_shows_blocks_film_vote" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"vote_round_id" integer NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "game_shows" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"event_date" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "question_blocks" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"play_mode" "enum_question_blocks_play_mode" DEFAULT 'inOrder' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "question_blocks_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"questions_id" integer
  );
  
  CREATE TABLE "questions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"prompt" varchar NOT NULL,
  	"answer" varchar NOT NULL,
  	"image_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "questions_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "vote_rounds_films" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"imdb_id" varchar,
  	"title" varchar,
  	"year" varchar,
  	"poster_id" integer,
  	"omdb_poster" varchar
  );
  
  CREATE TABLE "vote_rounds_result_counts" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"votes" numeric
  );
  
  CREATE TABLE "vote_rounds" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"vote_seconds" numeric DEFAULT 30 NOT NULL,
  	"result_winner" varchar,
  	"result_decided_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "game_sessions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"show_id" integer NOT NULL,
  	"room_code" varchar NOT NULL,
  	"status" "enum_game_sessions_status" DEFAULT 'live' NOT NULL,
  	"run_order" jsonb NOT NULL,
  	"current_step" numeric DEFAULT -1,
  	"started_at" timestamp(3) with time zone,
  	"ended_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "game_sessions_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"questions_id" integer
  );
  
  CREATE TABLE "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE "users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"game_shows_id" integer,
  	"question_blocks_id" integer,
  	"questions_id" integer,
  	"vote_rounds_id" integer,
  	"game_sessions_id" integer,
  	"media_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "game_shows_blocks_question_block" ADD CONSTRAINT "game_shows_blocks_question_block_block_id_question_blocks_id_fk" FOREIGN KEY ("block_id") REFERENCES "public"."question_blocks"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "game_shows_blocks_question_block" ADD CONSTRAINT "game_shows_blocks_question_block_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."game_shows"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "game_shows_blocks_film_vote" ADD CONSTRAINT "game_shows_blocks_film_vote_vote_round_id_vote_rounds_id_fk" FOREIGN KEY ("vote_round_id") REFERENCES "public"."vote_rounds"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "game_shows_blocks_film_vote" ADD CONSTRAINT "game_shows_blocks_film_vote_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."game_shows"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "question_blocks_rels" ADD CONSTRAINT "question_blocks_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."question_blocks"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "question_blocks_rels" ADD CONSTRAINT "question_blocks_rels_questions_fk" FOREIGN KEY ("questions_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "questions" ADD CONSTRAINT "questions_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "questions_texts" ADD CONSTRAINT "questions_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "vote_rounds_films" ADD CONSTRAINT "vote_rounds_films_poster_id_media_id_fk" FOREIGN KEY ("poster_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "vote_rounds_films" ADD CONSTRAINT "vote_rounds_films_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."vote_rounds"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "vote_rounds_result_counts" ADD CONSTRAINT "vote_rounds_result_counts_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."vote_rounds"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "game_sessions" ADD CONSTRAINT "game_sessions_show_id_game_shows_id_fk" FOREIGN KEY ("show_id") REFERENCES "public"."game_shows"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "game_sessions_rels" ADD CONSTRAINT "game_sessions_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."game_sessions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "game_sessions_rels" ADD CONSTRAINT "game_sessions_rels_questions_fk" FOREIGN KEY ("questions_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_game_shows_fk" FOREIGN KEY ("game_shows_id") REFERENCES "public"."game_shows"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_question_blocks_fk" FOREIGN KEY ("question_blocks_id") REFERENCES "public"."question_blocks"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_questions_fk" FOREIGN KEY ("questions_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_vote_rounds_fk" FOREIGN KEY ("vote_rounds_id") REFERENCES "public"."vote_rounds"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_game_sessions_fk" FOREIGN KEY ("game_sessions_id") REFERENCES "public"."game_sessions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "game_shows_blocks_question_block_order_idx" ON "game_shows_blocks_question_block" USING btree ("_order");
  CREATE INDEX "game_shows_blocks_question_block_parent_id_idx" ON "game_shows_blocks_question_block" USING btree ("_parent_id");
  CREATE INDEX "game_shows_blocks_question_block_path_idx" ON "game_shows_blocks_question_block" USING btree ("_path");
  CREATE INDEX "game_shows_blocks_question_block_block_idx" ON "game_shows_blocks_question_block" USING btree ("block_id");
  CREATE INDEX "game_shows_blocks_film_vote_order_idx" ON "game_shows_blocks_film_vote" USING btree ("_order");
  CREATE INDEX "game_shows_blocks_film_vote_parent_id_idx" ON "game_shows_blocks_film_vote" USING btree ("_parent_id");
  CREATE INDEX "game_shows_blocks_film_vote_path_idx" ON "game_shows_blocks_film_vote" USING btree ("_path");
  CREATE INDEX "game_shows_blocks_film_vote_vote_round_idx" ON "game_shows_blocks_film_vote" USING btree ("vote_round_id");
  CREATE INDEX "game_shows_updated_at_idx" ON "game_shows" USING btree ("updated_at");
  CREATE INDEX "game_shows_created_at_idx" ON "game_shows" USING btree ("created_at");
  CREATE INDEX "question_blocks_updated_at_idx" ON "question_blocks" USING btree ("updated_at");
  CREATE INDEX "question_blocks_created_at_idx" ON "question_blocks" USING btree ("created_at");
  CREATE INDEX "question_blocks_rels_order_idx" ON "question_blocks_rels" USING btree ("order");
  CREATE INDEX "question_blocks_rels_parent_idx" ON "question_blocks_rels" USING btree ("parent_id");
  CREATE INDEX "question_blocks_rels_path_idx" ON "question_blocks_rels" USING btree ("path");
  CREATE INDEX "question_blocks_rels_questions_id_idx" ON "question_blocks_rels" USING btree ("questions_id");
  CREATE INDEX "questions_image_idx" ON "questions" USING btree ("image_id");
  CREATE INDEX "questions_updated_at_idx" ON "questions" USING btree ("updated_at");
  CREATE INDEX "questions_created_at_idx" ON "questions" USING btree ("created_at");
  CREATE INDEX "questions_texts_order_parent" ON "questions_texts" USING btree ("order","parent_id");
  CREATE INDEX "vote_rounds_films_order_idx" ON "vote_rounds_films" USING btree ("_order");
  CREATE INDEX "vote_rounds_films_parent_id_idx" ON "vote_rounds_films" USING btree ("_parent_id");
  CREATE INDEX "vote_rounds_films_poster_idx" ON "vote_rounds_films" USING btree ("poster_id");
  CREATE INDEX "vote_rounds_result_counts_order_idx" ON "vote_rounds_result_counts" USING btree ("_order");
  CREATE INDEX "vote_rounds_result_counts_parent_id_idx" ON "vote_rounds_result_counts" USING btree ("_parent_id");
  CREATE INDEX "vote_rounds_updated_at_idx" ON "vote_rounds" USING btree ("updated_at");
  CREATE INDEX "vote_rounds_created_at_idx" ON "vote_rounds" USING btree ("created_at");
  CREATE INDEX "game_sessions_show_idx" ON "game_sessions" USING btree ("show_id");
  CREATE INDEX "game_sessions_room_code_idx" ON "game_sessions" USING btree ("room_code");
  CREATE INDEX "game_sessions_updated_at_idx" ON "game_sessions" USING btree ("updated_at");
  CREATE INDEX "game_sessions_created_at_idx" ON "game_sessions" USING btree ("created_at");
  CREATE INDEX "game_sessions_rels_order_idx" ON "game_sessions_rels" USING btree ("order");
  CREATE INDEX "game_sessions_rels_parent_idx" ON "game_sessions_rels" USING btree ("parent_id");
  CREATE INDEX "game_sessions_rels_path_idx" ON "game_sessions_rels" USING btree ("path");
  CREATE INDEX "game_sessions_rels_questions_id_idx" ON "game_sessions_rels" USING btree ("questions_id");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_game_shows_id_idx" ON "payload_locked_documents_rels" USING btree ("game_shows_id");
  CREATE INDEX "payload_locked_documents_rels_question_blocks_id_idx" ON "payload_locked_documents_rels" USING btree ("question_blocks_id");
  CREATE INDEX "payload_locked_documents_rels_questions_id_idx" ON "payload_locked_documents_rels" USING btree ("questions_id");
  CREATE INDEX "payload_locked_documents_rels_vote_rounds_id_idx" ON "payload_locked_documents_rels" USING btree ("vote_rounds_id");
  CREATE INDEX "payload_locked_documents_rels_game_sessions_id_idx" ON "payload_locked_documents_rels" USING btree ("game_sessions_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "game_shows_blocks_question_block" CASCADE;
  DROP TABLE "game_shows_blocks_film_vote" CASCADE;
  DROP TABLE "game_shows" CASCADE;
  DROP TABLE "question_blocks" CASCADE;
  DROP TABLE "question_blocks_rels" CASCADE;
  DROP TABLE "questions" CASCADE;
  DROP TABLE "questions_texts" CASCADE;
  DROP TABLE "vote_rounds_films" CASCADE;
  DROP TABLE "vote_rounds_result_counts" CASCADE;
  DROP TABLE "vote_rounds" CASCADE;
  DROP TABLE "game_sessions" CASCADE;
  DROP TABLE "game_sessions_rels" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TYPE "public"."enum_question_blocks_play_mode";
  DROP TYPE "public"."enum_game_sessions_status";`)
}
