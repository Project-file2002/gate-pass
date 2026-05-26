-- ============================================================
-- GatePass - Digital Hostel Outing Approval System
-- Database Schema for Microsoft SQL Server
-- ============================================================

-- Create the database (run separately if needed)
-- CREATE DATABASE GatePassDB;
-- GO
-- USE GatePassDB;
-- GO

-- ============================================================
-- Table: GatePasses
-- Stores all outing requests submitted by students.
-- ============================================================
CREATE TABLE GatePasses (
    PassId          INT             IDENTITY(1,1) PRIMARY KEY,
    StudentId       VARCHAR(50)     NOT NULL,
    RoomNumber      VARCHAR(10)     NOT NULL,
    Destination     VARCHAR(250)    NOT NULL,
    OutboundAt      DATETIME        NOT NULL,
    InboundAt       DATETIME        NOT NULL,
    PurposeCategory VARCHAR(50)     NOT NULL,
    Status          VARCHAR(20)     NOT NULL DEFAULT 'PENDING',
    CreatedAt       DATETIME        NOT NULL DEFAULT GETDATE(),
    ApprovedAt      DATETIME        NULL,
    RejectedAt      DATETIME        NULL,
    RejectionReason VARCHAR(200)    NULL,

    -- Ensure Status only accepts valid lifecycle states
    CONSTRAINT CK_GatePasses_Status CHECK (
        Status IN ('PENDING', 'APPROVED', 'REJECTED')
    ),

    -- Ensure InboundAt is after OutboundAt
    CONSTRAINT CK_GatePasses_Dates CHECK (
        InboundAt > OutboundAt
    ),

    -- Ensure RejectionReason is provided when status is REJECTED
    CONSTRAINT CK_GatePasses_Rejection CHECK (
        NOT (Status = 'REJECTED' AND RejectionReason IS NULL)
    )
);

-- ============================================================
-- Index: Prevent overlapping active passes per student
-- A student cannot have >1 pass in PENDING or APPROVED state.
-- ============================================================
CREATE UNIQUE NONCLUSTERED INDEX IX_GatePasses_ActivePass
    ON GatePasses (StudentId)
    WHERE Status IN ('PENDING', 'APPROVED');

-- ============================================================
-- Index: Speed up warden dashboard queries (sorting by departure)
-- ============================================================
CREATE NONCLUSTERED INDEX IX_GatePasses_Status_Outbound
    ON GatePasses (Status, OutboundAt)
    INCLUDE (StudentId, RoomNumber, Destination, PurposeCategory, CreatedAt);

-- ============================================================
-- Index: Speed up archived record searches by StudentId
-- ============================================================
CREATE NONCLUSTERED INDEX IX_GatePasses_StudentId
    ON GatePasses (StudentId, CreatedAt DESC);

-- ============================================================
-- Table: ErrorLogs
-- Stores application-level errors for debugging.
-- ============================================================
CREATE TABLE ErrorLogs (
    ErrorId     INT             IDENTITY(1,1) PRIMARY KEY,
    Timestamp   DATETIME        NOT NULL DEFAULT GETDATE(),
    Level       VARCHAR(20)     NOT NULL DEFAULT 'ERROR',
    Message     VARCHAR(MAX)    NOT NULL,
    StackTrace  VARCHAR(MAX)    NULL,
    Source      VARCHAR(255)    NULL,
    RequestPath VARCHAR(500)    NULL,
    RequestMethod VARCHAR(10)   NULL,
    UserAgent   VARCHAR(500)    NULL,
    IpAddress   VARCHAR(50)     NULL
);

-- ============================================================
-- Stored Procedure: sp_SubmitGatePass
-- Atomically creates a new pass (with overlap protection).
-- ============================================================
CREATE PROCEDURE sp_SubmitGatePass
    @StudentId       VARCHAR(50),
    @RoomNumber      VARCHAR(10),
    @Destination     VARCHAR(250),
    @OutboundAt      DATETIME,
    @InboundAt       DATETIME,
    @PurposeCategory VARCHAR(50)
AS
BEGIN
    SET NOCOUNT ON;

    -- Check for existing active pass
    IF EXISTS (
        SELECT 1 FROM GatePasses
        WHERE StudentId = @StudentId
          AND Status IN ('PENDING', 'APPROVED')
    )
    BEGIN
        RAISERROR('Active pass already exists. Cannot submit overlapping request.', 16, 1);
        RETURN;
    END;

    INSERT INTO GatePasses (StudentId, RoomNumber, Destination, OutboundAt, InboundAt, PurposeCategory)
    VALUES (@StudentId, @RoomNumber, @Destination, @OutboundAt, @InboundAt, @PurposeCategory);

    SELECT SCOPE_IDENTITY() AS PassId;
END;
GO

-- ============================================================
-- Stored Procedure: sp_ApproveGatePass
-- Approves a pass and logs the timestamp.
-- ============================================================
CREATE PROCEDURE sp_ApproveGatePass
    @PassId INT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @CurrentStatus VARCHAR(20);

    SELECT @CurrentStatus = Status FROM GatePasses WHERE PassId = @PassId;

    IF @CurrentStatus IS NULL
    BEGIN
        RAISERROR('Gate pass not found.', 16, 1);
        RETURN;
    END;

    IF @CurrentStatus != 'PENDING'
    BEGIN
        RAISERROR('Only PENDING passes can be approved. Current status: %s', 16, 1, @CurrentStatus);
        RETURN;
    END;

    UPDATE GatePasses
    SET Status = 'APPROVED',
        ApprovedAt = GETDATE()
    WHERE PassId = @PassId;
END;
GO

-- ============================================================
-- Stored Procedure: sp_RejectGatePass
-- Rejects a pass with a mandatory reason.
-- ============================================================
CREATE PROCEDURE sp_RejectGatePass
    @PassId          INT,
    @RejectionReason VARCHAR(200)
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @CurrentStatus VARCHAR(20);

    SELECT @CurrentStatus = Status FROM GatePasses WHERE PassId = @PassId;

    IF @CurrentStatus IS NULL
    BEGIN
        RAISERROR('Gate pass not found.', 16, 1);
        RETURN;
    END;

    IF @CurrentStatus != 'PENDING'
    BEGIN
        RAISERROR('Only PENDING passes can be rejected. Current status: %s', 16, 1, @CurrentStatus);
        RETURN;
    END;

    IF @RejectionReason IS NULL OR @RejectionReason = ''
    BEGIN
        RAISERROR('Rejection reason is mandatory.', 16, 1);
        RETURN;
    END;

    UPDATE GatePasses
    SET Status = 'REJECTED',
        RejectedAt = GETDATE(),
        RejectionReason = @RejectionReason
    WHERE PassId = @PassId;
END;
GO
