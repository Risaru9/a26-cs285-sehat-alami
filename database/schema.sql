--
-- PostgreSQL database dump
--

\restrict hjIwkkfNxvhFSflmOTPQrcaTJ9tLLJ1w2D4TyNmUAfOQVDp7r6OOyZB1mGZqu7I

-- Dumped from database version 17.12
-- Dumped by pg_dump version 18.7

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA IF NOT EXISTS public;


--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA public IS 'standard public schema';


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: ai_generations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ai_generations (
    id bigint NOT NULL,
    session_id bigint NOT NULL,
    user_id bigint NOT NULL,
    prompt_message_id bigint,
    response_message_id bigint,
    provider character varying(50) NOT NULL,
    model_name character varying(100) NOT NULL,
    generation_type character varying(50),
    generation_status character varying(20) DEFAULT 'processing'::character varying NOT NULL,
    prompt_tokens integer,
    completion_tokens integer,
    error_message text,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    completed_at timestamp with time zone,
    CONSTRAINT ai_generations_generation_status_check CHECK (((generation_status)::text = ANY ((ARRAY['processing'::character varying, 'success'::character varying, 'failed'::character varying])::text[])))
);


--
-- Name: ai_generations_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.ai_generations ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.ai_generations_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: booking_reminders; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.booking_reminders (
    id bigint NOT NULL,
    booking_id bigint NOT NULL,
    reminder_type character varying(30) DEFAULT 'before_30_minutes'::character varying NOT NULL,
    scheduled_at timestamp with time zone NOT NULL,
    sent_at timestamp with time zone,
    status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    error_message text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_reminder_status CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'sent'::character varying, 'cancelled'::character varying, 'failed'::character varying])::text[])))
);


--
-- Name: booking_reminders_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.booking_reminders ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.booking_reminders_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: bookings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.bookings (
    id bigint NOT NULL,
    booking_code character varying(20) NOT NULL,
    patient_id bigint NOT NULL,
    service_id bigint,
    created_by bigint NOT NULL,
    booking_date date NOT NULL,
    booking_time time without time zone NOT NULL,
    booking_status character varying(20) DEFAULT 'scheduled'::character varying NOT NULL,
    attendance_status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    booking_source character varying(20),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_attendance_status CHECK (((attendance_status)::text = ANY ((ARRAY['pending'::character varying, 'present'::character varying, 'absent'::character varying])::text[]))),
    CONSTRAINT chk_booking_status CHECK (((booking_status)::text = ANY ((ARRAY['scheduled'::character varying, 'cancelled'::character varying, 'completed'::character varying])::text[])))
);


--
-- Name: bookings_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.bookings ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.bookings_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: chat_messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.chat_messages (
    id bigint NOT NULL,
    session_id bigint NOT NULL,
    sender_type character varying(20) NOT NULL,
    message_content text NOT NULL,
    citations jsonb,
    metadata jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chat_messages_sender_type_check CHECK (((sender_type)::text = ANY ((ARRAY['user'::character varying, 'assistant'::character varying, 'system'::character varying])::text[])))
);


--
-- Name: chat_messages_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.chat_messages ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.chat_messages_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: chat_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.chat_sessions (
    id bigint NOT NULL,
    user_id bigint NOT NULL,
    session_title character varying(150),
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: chat_sessions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.chat_sessions ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.chat_sessions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: embedding_jobs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.embedding_jobs (
    id bigint NOT NULL,
    document_id bigint NOT NULL,
    job_type character varying(30) NOT NULL,
    job_status character varying(20) DEFAULT 'queued'::character varying NOT NULL,
    error_message text,
    started_at timestamp with time zone,
    completed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT embedding_jobs_job_status_check CHECK (((job_status)::text = ANY ((ARRAY['queued'::character varying, 'processing'::character varying, 'success'::character varying, 'failed'::character varying])::text[]))),
    CONSTRAINT embedding_jobs_job_type_check CHECK (((job_type)::text = ANY ((ARRAY['extract'::character varying, 'embed'::character varying, 'rebuild'::character varying])::text[])))
);


--
-- Name: embedding_jobs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.embedding_jobs ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.embedding_jobs_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: integration_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.integration_logs (
    id bigint NOT NULL,
    service_name character varying(100) NOT NULL,
    operation character varying(100) NOT NULL,
    request_id character varying(100),
    status character varying(20) NOT NULL,
    http_status integer,
    duration_ms integer,
    error_code character varying(100),
    error_message text,
    metadata jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT integration_logs_status_check CHECK (((status)::text = ANY ((ARRAY['success'::character varying, 'failed'::character varying, 'timeout'::character varying])::text[])))
);


--
-- Name: integration_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.integration_logs ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.integration_logs_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: knowledge_chunks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.knowledge_chunks (
    id bigint NOT NULL,
    document_id bigint NOT NULL,
    chunk_index integer NOT NULL,
    chunk_content text NOT NULL,
    token_count integer,
    embedding jsonb,
    metadata jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: knowledge_chunks_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.knowledge_chunks ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.knowledge_chunks_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: knowledge_documents; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.knowledge_documents (
    id bigint NOT NULL,
    source_id bigint,
    document_title character varying(200) NOT NULL,
    file_path character varying(500),
    extracted_content text,
    document_status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    is_active boolean DEFAULT false NOT NULL,
    uploaded_by bigint,
    approved_by bigint,
    approved_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT knowledge_documents_document_status_check CHECK (((document_status)::text = ANY ((ARRAY['pending'::character varying, 'processing'::character varying, 'approved'::character varying, 'rejected'::character varying, 'failed'::character varying])::text[])))
);


--
-- Name: knowledge_documents_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.knowledge_documents ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.knowledge_documents_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: knowledge_sources; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.knowledge_sources (
    id bigint NOT NULL,
    source_name character varying(150) NOT NULL,
    source_type character varying(50) NOT NULL,
    description text,
    source_url character varying(500),
    approval_status character varying(20) DEFAULT 'draft'::character varying NOT NULL,
    is_active boolean DEFAULT false NOT NULL,
    approved_by bigint,
    approved_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT knowledge_sources_approval_status_check CHECK (((approval_status)::text = ANY ((ARRAY['draft'::character varying, 'approved'::character varying, 'rejected'::character varying])::text[])))
);


--
-- Name: knowledge_sources_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.knowledge_sources ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.knowledge_sources_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: medical_record_anamnesis; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.medical_record_anamnesis (
    id bigint NOT NULL,
    medical_record_id bigint NOT NULL,
    main_complaint text,
    complaint_duration character varying(150),
    complaint_location text,
    pain_level integer,
    accompanying_complaints text,
    previous_diseases text,
    allergy_history text,
    current_medications text,
    previous_therapy_history text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT medical_record_anamnesis_pain_level_check CHECK (((pain_level >= 0) AND (pain_level <= 10)))
);


--
-- Name: medical_record_anamnesis_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.medical_record_anamnesis ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.medical_record_anamnesis_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: medical_record_consents; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.medical_record_consents (
    id bigint NOT NULL,
    medical_record_id bigint NOT NULL,
    consent_given boolean DEFAULT false NOT NULL,
    patient_signed_name character varying(100),
    patient_signature_path character varying(500),
    practitioner_signed_name character varying(100),
    practitioner_signature_path character varying(500),
    signed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: medical_record_consents_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.medical_record_consents ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.medical_record_consents_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: medical_record_evaluations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.medical_record_evaluations (
    id bigint NOT NULL,
    medical_record_id bigint NOT NULL,
    patient_response text,
    complaint_changes text,
    side_effects text,
    next_therapy_plan text,
    patient_education text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: medical_record_evaluations_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.medical_record_evaluations ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.medical_record_evaluations_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: medical_record_examinations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.medical_record_examinations (
    id bigint NOT NULL,
    medical_record_id bigint NOT NULL,
    systolic_pressure integer,
    diastolic_pressure integer,
    pulse_rate integer,
    temperature numeric(4,1),
    physical_examination text,
    tongue_examination text,
    pulse_examination text,
    working_diagnosis text,
    tcm_diagnosis text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: medical_record_examinations_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.medical_record_examinations ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.medical_record_examinations_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: medical_record_treatments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.medical_record_treatments (
    id bigint NOT NULL,
    medical_record_id bigint NOT NULL,
    service_id bigint,
    therapy_type character varying(50) NOT NULL,
    acupuncture_points text,
    needle_count integer,
    duration_minutes integer,
    electroacupuncture boolean DEFAULT false NOT NULL,
    moxibustion boolean DEFAULT false NOT NULL,
    additional_actions text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: medical_record_treatments_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.medical_record_treatments ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.medical_record_treatments_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: medical_records; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.medical_records (
    id bigint NOT NULL,
    record_code character varying(20) NOT NULL,
    patient_id bigint NOT NULL,
    booking_id bigint,
    service_id bigint,
    practitioner_id bigint,
    recorded_by bigint NOT NULL,
    service_date date NOT NULL,
    record_status character varying(20) DEFAULT 'draft'::character varying NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_record_status CHECK (((record_status)::text = ANY ((ARRAY['draft'::character varying, 'completed'::character varying])::text[])))
);


--
-- Name: medical_records_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.medical_records ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.medical_records_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: patient_features; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.patient_features (
    id bigint NOT NULL,
    patient_id bigint NOT NULL,
    reference_date date NOT NULL,
    distinct_visit_count integer DEFAULT 0 NOT NULL,
    days_since_last_visit integer,
    median_visit_interval_days numeric(10,2),
    data_sufficient boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: patient_features_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.patient_features ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.patient_features_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: patients; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.patients (
    id bigint NOT NULL,
    patient_code character varying(20) NOT NULL,
    name character varying(100) NOT NULL,
    birth_date date,
    gender character varying(20),
    phone character varying(20),
    address text,
    occupation character varying(100),
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: patients_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.patients ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.patients_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: practitioners; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.practitioners (
    id bigint NOT NULL,
    name character varying(100) NOT NULL,
    qualification character varying(150),
    phone character varying(20),
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: practitioners_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.practitioners ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.practitioners_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: prediction_evaluations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.prediction_evaluations (
    id bigint NOT NULL,
    prediction_id bigint NOT NULL,
    actual_return boolean,
    evaluation_status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    target_start_date date,
    target_end_date date,
    evaluated_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_evaluation_status CHECK (((evaluation_status)::text = ANY ((ARRAY['pending'::character varying, 'evaluated'::character varying, 'insufficient_data'::character varying])::text[])))
);


--
-- Name: prediction_evaluations_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.prediction_evaluations ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.prediction_evaluations_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: return_predictions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.return_predictions (
    id bigint NOT NULL,
    patient_id bigint NOT NULL,
    feature_id bigint NOT NULL,
    model_version character varying(50) NOT NULL,
    reference_date date NOT NULL,
    prediction_window_days integer DEFAULT 30 NOT NULL,
    return_probability numeric(5,4),
    potential_customer boolean,
    data_sufficient boolean DEFAULT false NOT NULL,
    prediction_status character varying(20) DEFAULT 'processing'::character varying NOT NULL,
    prediction_reason text,
    error_message text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    completed_at timestamp with time zone,
    CONSTRAINT chk_prediction_probability CHECK (((return_probability IS NULL) OR ((return_probability >= (0)::numeric) AND (return_probability <= (1)::numeric)))),
    CONSTRAINT chk_prediction_status CHECK (((prediction_status)::text = ANY ((ARRAY['processing'::character varying, 'success'::character varying, 'failed'::character varying])::text[])))
);


--
-- Name: return_predictions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.return_predictions ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.return_predictions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: services; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.services (
    id bigint NOT NULL,
    service_name character varying(100) NOT NULL,
    description text,
    price numeric(12,2),
    duration_minutes integer,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: services_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.services ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.services_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: test_bookings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.test_bookings (
    id bigint NOT NULL,
    patient_id bigint NOT NULL,
    booking_date date NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: test_bookings_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.test_bookings ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.test_bookings_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: test_connection; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.test_connection (
    id bigint NOT NULL,
    name character varying(100) NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: test_connection_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.test_connection ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.test_connection_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id bigint NOT NULL,
    name character varying(100) NOT NULL,
    username character varying(50) NOT NULL,
    password character varying(255) NOT NULL,
    role character varying(20) NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT users_role_check CHECK (((role)::text = ANY ((ARRAY['admin'::character varying, 'owner'::character varying])::text[])))
);


--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.users ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.users_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: ai_generations ai_generations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_generations
    ADD CONSTRAINT ai_generations_pkey PRIMARY KEY (id);


--
-- Name: booking_reminders booking_reminders_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.booking_reminders
    ADD CONSTRAINT booking_reminders_pkey PRIMARY KEY (id);


--
-- Name: bookings bookings_booking_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT bookings_booking_code_key UNIQUE (booking_code);


--
-- Name: bookings bookings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT bookings_pkey PRIMARY KEY (id);


--
-- Name: chat_messages chat_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_messages
    ADD CONSTRAINT chat_messages_pkey PRIMARY KEY (id);


--
-- Name: chat_sessions chat_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_sessions
    ADD CONSTRAINT chat_sessions_pkey PRIMARY KEY (id);


--
-- Name: embedding_jobs embedding_jobs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.embedding_jobs
    ADD CONSTRAINT embedding_jobs_pkey PRIMARY KEY (id);


--
-- Name: integration_logs integration_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.integration_logs
    ADD CONSTRAINT integration_logs_pkey PRIMARY KEY (id);


--
-- Name: knowledge_chunks knowledge_chunks_document_id_chunk_index_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_chunks
    ADD CONSTRAINT knowledge_chunks_document_id_chunk_index_key UNIQUE (document_id, chunk_index);


--
-- Name: knowledge_chunks knowledge_chunks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_chunks
    ADD CONSTRAINT knowledge_chunks_pkey PRIMARY KEY (id);


--
-- Name: knowledge_documents knowledge_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_documents
    ADD CONSTRAINT knowledge_documents_pkey PRIMARY KEY (id);


--
-- Name: knowledge_sources knowledge_sources_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_sources
    ADD CONSTRAINT knowledge_sources_pkey PRIMARY KEY (id);


--
-- Name: medical_record_anamnesis medical_record_anamnesis_medical_record_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_record_anamnesis
    ADD CONSTRAINT medical_record_anamnesis_medical_record_id_key UNIQUE (medical_record_id);


--
-- Name: medical_record_anamnesis medical_record_anamnesis_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_record_anamnesis
    ADD CONSTRAINT medical_record_anamnesis_pkey PRIMARY KEY (id);


--
-- Name: medical_record_consents medical_record_consents_medical_record_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_record_consents
    ADD CONSTRAINT medical_record_consents_medical_record_id_key UNIQUE (medical_record_id);


--
-- Name: medical_record_consents medical_record_consents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_record_consents
    ADD CONSTRAINT medical_record_consents_pkey PRIMARY KEY (id);


--
-- Name: medical_record_evaluations medical_record_evaluations_medical_record_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_record_evaluations
    ADD CONSTRAINT medical_record_evaluations_medical_record_id_key UNIQUE (medical_record_id);


--
-- Name: medical_record_evaluations medical_record_evaluations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_record_evaluations
    ADD CONSTRAINT medical_record_evaluations_pkey PRIMARY KEY (id);


--
-- Name: medical_record_examinations medical_record_examinations_medical_record_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_record_examinations
    ADD CONSTRAINT medical_record_examinations_medical_record_id_key UNIQUE (medical_record_id);


--
-- Name: medical_record_examinations medical_record_examinations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_record_examinations
    ADD CONSTRAINT medical_record_examinations_pkey PRIMARY KEY (id);


--
-- Name: medical_record_treatments medical_record_treatments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_record_treatments
    ADD CONSTRAINT medical_record_treatments_pkey PRIMARY KEY (id);


--
-- Name: medical_records medical_records_booking_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_records
    ADD CONSTRAINT medical_records_booking_id_key UNIQUE (booking_id);


--
-- Name: medical_records medical_records_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_records
    ADD CONSTRAINT medical_records_pkey PRIMARY KEY (id);


--
-- Name: medical_records medical_records_record_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_records
    ADD CONSTRAINT medical_records_record_code_key UNIQUE (record_code);


--
-- Name: patient_features patient_features_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient_features
    ADD CONSTRAINT patient_features_pkey PRIMARY KEY (id);


--
-- Name: patients patients_patient_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patients
    ADD CONSTRAINT patients_patient_code_key UNIQUE (patient_code);


--
-- Name: patients patients_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patients
    ADD CONSTRAINT patients_pkey PRIMARY KEY (id);


--
-- Name: practitioners practitioners_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.practitioners
    ADD CONSTRAINT practitioners_pkey PRIMARY KEY (id);


--
-- Name: prediction_evaluations prediction_evaluations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.prediction_evaluations
    ADD CONSTRAINT prediction_evaluations_pkey PRIMARY KEY (id);


--
-- Name: prediction_evaluations prediction_evaluations_prediction_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.prediction_evaluations
    ADD CONSTRAINT prediction_evaluations_prediction_id_key UNIQUE (prediction_id);


--
-- Name: return_predictions return_predictions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.return_predictions
    ADD CONSTRAINT return_predictions_pkey PRIMARY KEY (id);


--
-- Name: services services_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.services
    ADD CONSTRAINT services_pkey PRIMARY KEY (id);


--
-- Name: test_bookings test_bookings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.test_bookings
    ADD CONSTRAINT test_bookings_pkey PRIMARY KEY (id);


--
-- Name: test_connection test_connection_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.test_connection
    ADD CONSTRAINT test_connection_pkey PRIMARY KEY (id);


--
-- Name: booking_reminders uq_booking_reminder; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.booking_reminders
    ADD CONSTRAINT uq_booking_reminder UNIQUE (booking_id, reminder_type, scheduled_at);


--
-- Name: patient_features uq_patient_features; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient_features
    ADD CONSTRAINT uq_patient_features UNIQUE (patient_id, reference_date);


--
-- Name: return_predictions uq_patient_prediction; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.return_predictions
    ADD CONSTRAINT uq_patient_prediction UNIQUE (patient_id, reference_date, model_version);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: users users_username_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_username_key UNIQUE (username);


--
-- Name: idx_ai_generations_session; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_ai_generations_session ON public.ai_generations USING btree (session_id, started_at);


--
-- Name: idx_ai_generations_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_ai_generations_user ON public.ai_generations USING btree (user_id);


--
-- Name: idx_chat_messages_session; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_chat_messages_session ON public.chat_messages USING btree (session_id, created_at);


--
-- Name: idx_chat_sessions_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_chat_sessions_user ON public.chat_sessions USING btree (user_id);


--
-- Name: idx_embedding_jobs_document; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_embedding_jobs_document ON public.embedding_jobs USING btree (document_id);


--
-- Name: idx_integration_logs_request; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_integration_logs_request ON public.integration_logs USING btree (request_id);


--
-- Name: idx_integration_logs_service; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_integration_logs_service ON public.integration_logs USING btree (service_name, created_at);


--
-- Name: idx_knowledge_chunks_document; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_knowledge_chunks_document ON public.knowledge_chunks USING btree (document_id);


--
-- Name: idx_knowledge_documents_source; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_knowledge_documents_source ON public.knowledge_documents USING btree (source_id);


--
-- Name: ai_generations ai_generations_prompt_message_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_generations
    ADD CONSTRAINT ai_generations_prompt_message_id_fkey FOREIGN KEY (prompt_message_id) REFERENCES public.chat_messages(id) ON DELETE SET NULL;


--
-- Name: ai_generations ai_generations_response_message_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_generations
    ADD CONSTRAINT ai_generations_response_message_id_fkey FOREIGN KEY (response_message_id) REFERENCES public.chat_messages(id) ON DELETE SET NULL;


--
-- Name: ai_generations ai_generations_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_generations
    ADD CONSTRAINT ai_generations_session_id_fkey FOREIGN KEY (session_id) REFERENCES public.chat_sessions(id) ON DELETE CASCADE;


--
-- Name: ai_generations ai_generations_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_generations
    ADD CONSTRAINT ai_generations_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: chat_messages chat_messages_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_messages
    ADD CONSTRAINT chat_messages_session_id_fkey FOREIGN KEY (session_id) REFERENCES public.chat_sessions(id) ON DELETE CASCADE;


--
-- Name: chat_sessions chat_sessions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_sessions
    ADD CONSTRAINT chat_sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: embedding_jobs embedding_jobs_document_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.embedding_jobs
    ADD CONSTRAINT embedding_jobs_document_id_fkey FOREIGN KEY (document_id) REFERENCES public.knowledge_documents(id) ON DELETE CASCADE;


--
-- Name: medical_record_anamnesis fk_anamnesis_record; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_record_anamnesis
    ADD CONSTRAINT fk_anamnesis_record FOREIGN KEY (medical_record_id) REFERENCES public.medical_records(id) ON DELETE CASCADE;


--
-- Name: bookings fk_bookings_patient; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT fk_bookings_patient FOREIGN KEY (patient_id) REFERENCES public.patients(id);


--
-- Name: bookings fk_bookings_service; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT fk_bookings_service FOREIGN KEY (service_id) REFERENCES public.services(id);


--
-- Name: bookings fk_bookings_user; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT fk_bookings_user FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: medical_record_consents fk_consents_record; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_record_consents
    ADD CONSTRAINT fk_consents_record FOREIGN KEY (medical_record_id) REFERENCES public.medical_records(id) ON DELETE CASCADE;


--
-- Name: prediction_evaluations fk_evaluations_prediction; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.prediction_evaluations
    ADD CONSTRAINT fk_evaluations_prediction FOREIGN KEY (prediction_id) REFERENCES public.return_predictions(id) ON DELETE CASCADE;


--
-- Name: medical_record_evaluations fk_evaluations_record; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_record_evaluations
    ADD CONSTRAINT fk_evaluations_record FOREIGN KEY (medical_record_id) REFERENCES public.medical_records(id) ON DELETE CASCADE;


--
-- Name: medical_record_examinations fk_examinations_record; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_record_examinations
    ADD CONSTRAINT fk_examinations_record FOREIGN KEY (medical_record_id) REFERENCES public.medical_records(id) ON DELETE CASCADE;


--
-- Name: patient_features fk_features_patient; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient_features
    ADD CONSTRAINT fk_features_patient FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;


--
-- Name: return_predictions fk_predictions_feature; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.return_predictions
    ADD CONSTRAINT fk_predictions_feature FOREIGN KEY (feature_id) REFERENCES public.patient_features(id);


--
-- Name: return_predictions fk_predictions_patient; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.return_predictions
    ADD CONSTRAINT fk_predictions_patient FOREIGN KEY (patient_id) REFERENCES public.patients(id);


--
-- Name: medical_records fk_records_booking; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_records
    ADD CONSTRAINT fk_records_booking FOREIGN KEY (booking_id) REFERENCES public.bookings(id);


--
-- Name: medical_records fk_records_patient; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_records
    ADD CONSTRAINT fk_records_patient FOREIGN KEY (patient_id) REFERENCES public.patients(id);


--
-- Name: medical_records fk_records_practitioner; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_records
    ADD CONSTRAINT fk_records_practitioner FOREIGN KEY (practitioner_id) REFERENCES public.practitioners(id);


--
-- Name: medical_records fk_records_service; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_records
    ADD CONSTRAINT fk_records_service FOREIGN KEY (service_id) REFERENCES public.services(id);


--
-- Name: medical_records fk_records_user; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_records
    ADD CONSTRAINT fk_records_user FOREIGN KEY (recorded_by) REFERENCES public.users(id);


--
-- Name: booking_reminders fk_reminders_booking; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.booking_reminders
    ADD CONSTRAINT fk_reminders_booking FOREIGN KEY (booking_id) REFERENCES public.bookings(id) ON DELETE CASCADE;


--
-- Name: test_bookings fk_test_bookings_patient; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.test_bookings
    ADD CONSTRAINT fk_test_bookings_patient FOREIGN KEY (patient_id) REFERENCES public.test_connection(id) ON DELETE CASCADE;


--
-- Name: medical_record_treatments fk_treatments_record; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_record_treatments
    ADD CONSTRAINT fk_treatments_record FOREIGN KEY (medical_record_id) REFERENCES public.medical_records(id) ON DELETE CASCADE;


--
-- Name: medical_record_treatments fk_treatments_service; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_record_treatments
    ADD CONSTRAINT fk_treatments_service FOREIGN KEY (service_id) REFERENCES public.services(id);


--
-- Name: knowledge_chunks knowledge_chunks_document_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_chunks
    ADD CONSTRAINT knowledge_chunks_document_id_fkey FOREIGN KEY (document_id) REFERENCES public.knowledge_documents(id) ON DELETE CASCADE;


--
-- Name: knowledge_documents knowledge_documents_approved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_documents
    ADD CONSTRAINT knowledge_documents_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: knowledge_documents knowledge_documents_source_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_documents
    ADD CONSTRAINT knowledge_documents_source_id_fkey FOREIGN KEY (source_id) REFERENCES public.knowledge_sources(id) ON DELETE SET NULL;


--
-- Name: knowledge_documents knowledge_documents_uploaded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_documents
    ADD CONSTRAINT knowledge_documents_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: knowledge_sources knowledge_sources_approved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_sources
    ADD CONSTRAINT knowledge_sources_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: ai_generations; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.ai_generations ENABLE ROW LEVEL SECURITY;

--
-- Name: booking_reminders; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.booking_reminders ENABLE ROW LEVEL SECURITY;

--
-- Name: bookings; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

--
-- Name: chat_messages; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

--
-- Name: chat_sessions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.chat_sessions ENABLE ROW LEVEL SECURITY;

--
-- Name: embedding_jobs; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.embedding_jobs ENABLE ROW LEVEL SECURITY;

--
-- Name: integration_logs; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.integration_logs ENABLE ROW LEVEL SECURITY;

--
-- Name: knowledge_chunks; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.knowledge_chunks ENABLE ROW LEVEL SECURITY;

--
-- Name: knowledge_documents; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.knowledge_documents ENABLE ROW LEVEL SECURITY;

--
-- Name: knowledge_sources; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.knowledge_sources ENABLE ROW LEVEL SECURITY;

--
-- Name: medical_record_anamnesis; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.medical_record_anamnesis ENABLE ROW LEVEL SECURITY;

--
-- Name: medical_record_consents; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.medical_record_consents ENABLE ROW LEVEL SECURITY;

--
-- Name: medical_record_evaluations; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.medical_record_evaluations ENABLE ROW LEVEL SECURITY;

--
-- Name: medical_record_examinations; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.medical_record_examinations ENABLE ROW LEVEL SECURITY;

--
-- Name: medical_record_treatments; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.medical_record_treatments ENABLE ROW LEVEL SECURITY;

--
-- Name: medical_records; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.medical_records ENABLE ROW LEVEL SECURITY;

--
-- Name: patient_features; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.patient_features ENABLE ROW LEVEL SECURITY;

--
-- Name: patients; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;

--
-- Name: practitioners; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.practitioners ENABLE ROW LEVEL SECURITY;

--
-- Name: prediction_evaluations; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.prediction_evaluations ENABLE ROW LEVEL SECURITY;

--
-- Name: return_predictions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.return_predictions ENABLE ROW LEVEL SECURITY;

--
-- Name: services; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;

--
-- Name: test_bookings; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.test_bookings ENABLE ROW LEVEL SECURITY;

--
-- Name: test_connection; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.test_connection ENABLE ROW LEVEL SECURITY;

--
-- Name: users; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

--
-- PostgreSQL database dump complete
--

\unrestrict hjIwkkfNxvhFSflmOTPQrcaTJ9tLLJ1w2D4TyNmUAfOQVDp7r6OOyZB1mGZqu7I

