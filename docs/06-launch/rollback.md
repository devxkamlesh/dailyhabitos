# Rollback Procedures

**Last Updated:** December 25, 2025  
**Status:** Emergency Procedures  
**Target:** Oracle Cloud Infrastructure

## Overview

This document outlines rollback procedures for Daily Habit OS deployed on Oracle Cloud. Covers application rollback, database recovery, and disaster recovery scenarios.

**Golden Rule:** Always have a tested rollback plan before any deployment.

## Rollback Scenarios

### Scenario 1: Application Deployment Failure
**Trigger:** New deployment causes errors, crashes, or performance issues
**Impact:** Users cannot access application
**Recovery Time:** 5-15 minutes

### Scenario 2: Database Migration Failure
**Trigger:** Schema migration causes data corruption or query failures
**Impact:** Data integrity issues, application errors
**Recovery Time:** 15-60 minutes

### Scenario 3: Infrastructure Failure
**Trigger:** VM crash, network issues, storage failure
**Impact:** Complete service outage
**Recovery Time:** 30-120 minutes

### Scenario 4: Security Incident
**Trigger:** Breach detected, unauthorized access
**Impact:** Data exposure risk
**Recovery Time:** Immediate isolation, full recovery varies

## Application Rollback

### Docker Container Rollback

#### Step 1: Identify Current and Previous Versions
Check current running version and available previous images.

#### Step 2: Stop Current Containers
Stop the problematic deployment gracefully.

#### Step 3: Update Docker Compose
Point to previous stable image tag.

#### Step 4: Start Previous Version
Bring up containers with previous version.

#### Step 5: Verify Health
Check application health endpoints and logs.

### Rollback Checklist
- [ ] Identify rollback target version
- [ ] Notify team of rollback initiation
- [ ] Stop current containers
- [ ] Update image tags
- [ ] Start previous version
- [ ] Verify health checks pass
- [ ] Test critical user flows
- [ ] Monitor for 30 minutes
- [ ] Document incident

### Version Management
- Keep last 5 Docker image versions
- Tag releases with semantic versioning
- Maintain deployment log with timestamps
- Store rollback-tested versions list

## Database Rollback

### Point-in-Time Recovery (PITR)

#### Prerequisites
- WAL archiving enabled
- Base backups available
- Recovery target time identified

#### Recovery Steps
1. Stop application containers
2. Stop PostgreSQL
3. Restore base backup
4. Apply WAL logs to target time
5. Start PostgreSQL
6. Verify data integrity
7. Start application containers

### Migration Rollback

#### Down Migration Strategy
- All migrations must have reversible down scripts
- Test down migrations in staging before production
- Keep migration history for audit

#### Rollback Steps
1. Stop application containers
2. Run down migration to target version
3. Verify schema matches expected state
4. Update application to compatible version
5. Start application containers
6. Verify functionality

### Data Recovery Scenarios

#### Accidental Data Deletion
- Use soft delete recovery (unset deleted_at)
- Restore from backup if hard deleted
- Check audit logs for deletion source

#### Data Corruption
- Identify corruption scope
- Restore affected tables from backup
- Replay transactions if possible
- Validate data integrity

#### Full Database Recovery
- Restore from latest backup
- Apply WAL logs to latest point
- Verify all tables and indexes
- Run integrity checks

## Infrastructure Rollback

### VM Recovery

#### VM Unresponsive
1. Attempt soft reboot via Oracle Console
2. If failed, force stop and start
3. Check boot logs for issues
4. Restore from boot volume backup if needed

#### VM Corrupted
1. Create new VM from backup
2. Attach data volumes
3. Update DNS/load balancer
4. Verify services start correctly

### Storage Recovery

#### Block Volume Issues
1. Detach problematic volume
2. Create volume from backup
3. Attach new volume to VM
4. Mount and verify data

#### Object Storage Issues
1. Check bucket accessibility
2. Restore objects from versioning
3. Verify file integrity
4. Update application if bucket changed

### Network Recovery

#### Connectivity Issues
1. Check security list rules
2. Verify route tables
3. Check internet gateway
4. Test from different network

#### DNS Issues
1. Verify DNS records
2. Check TTL values
3. Update if pointing to wrong IP
4. Wait for propagation

## Disaster Recovery

### Full Site Recovery

#### Recovery Point Objective (RPO)
- **Target:** < 1 hour data loss
- **Method:** Continuous WAL archiving + hourly backups

#### Recovery Time Objective (RTO)
- **Target:** < 4 hours full recovery
- **Method:** Automated recovery scripts + documented procedures

### Recovery Steps

#### Phase 1: Assessment (15 minutes)
- Identify failure scope
- Determine recovery strategy
- Notify stakeholders
- Assemble recovery team

#### Phase 2: Infrastructure (30-60 minutes)
- Provision new VM if needed
- Restore network configuration
- Set up security rules
- Configure DNS

#### Phase 3: Database (30-60 minutes)
- Restore PostgreSQL from backup
- Apply WAL logs
- Verify data integrity
- Test database connectivity

#### Phase 4: Application (15-30 minutes)
- Deploy application containers
- Configure environment variables
- Start all services
- Verify health checks

#### Phase 5: Validation (30 minutes)
- Test all critical flows
- Verify data accuracy
- Check integrations
- Monitor for issues

### Backup Verification

#### Weekly Backup Tests
- Restore backup to test environment
- Verify data integrity
- Test application functionality
- Document results

#### Monthly DR Drills
- Simulate full site failure
- Execute recovery procedures
- Measure actual RTO/RPO
- Update procedures based on findings

## Security Incident Response

### Immediate Actions

#### Step 1: Isolate
- Block suspicious IPs
- Revoke compromised credentials
- Isolate affected systems

#### Step 2: Assess
- Identify breach scope
- Check audit logs
- Determine data exposure

#### Step 3: Contain
- Patch vulnerability
- Reset all credentials
- Update security rules

#### Step 4: Recover
- Restore from clean backup if needed
- Verify system integrity
- Re-enable services gradually

#### Step 5: Document
- Create incident report
- Update security procedures
- Implement preventive measures

### Credential Rotation

#### Database Credentials
1. Generate new credentials
2. Update application config
3. Restart application
4. Revoke old credentials

#### API Keys
1. Generate new keys
2. Update environment variables
3. Restart services
4. Revoke old keys

#### SSL Certificates
1. Generate new certificates
2. Update Nginx configuration
3. Reload Nginx
4. Verify HTTPS working

## Communication Plan

### Internal Communication

#### Incident Channels
- Primary: Team chat channel
- Secondary: Email distribution list
- Emergency: Phone tree

#### Status Updates
- Initial: Within 15 minutes of detection
- Ongoing: Every 30 minutes during incident
- Resolution: Within 1 hour of recovery

### External Communication

#### User Notification
- Status page update
- In-app notification (if possible)
- Email for extended outages

#### Stakeholder Updates
- Executive summary
- Impact assessment
- Recovery timeline
- Post-incident report

## Rollback Testing

### Pre-Deployment Testing
- [ ] Test rollback in staging environment
- [ ] Verify down migrations work
- [ ] Test backup restoration
- [ ] Document any issues

### Post-Deployment Verification
- [ ] Confirm rollback artifacts available
- [ ] Verify backup completed
- [ ] Test health endpoints
- [ ] Monitor error rates

### Quarterly DR Tests
- [ ] Full site recovery drill
- [ ] Database recovery test
- [ ] Security incident simulation
- [ ] Update procedures based on results

## Monitoring and Alerts

### Rollback Triggers

#### Automatic Alerts
- Error rate > 5% for 5 minutes
- Response time > 5s for 5 minutes
- Health check failures > 3 consecutive
- Database connection failures

#### Manual Triggers
- User reports of critical issues
- Security team escalation
- Business decision to rollback

### Post-Rollback Monitoring
- Monitor error rates for 1 hour
- Check database performance
- Verify all integrations working
- Review logs for anomalies

## Documentation Requirements

### Incident Documentation
- Incident timeline
- Root cause analysis
- Actions taken
- Lessons learned

### Procedure Updates
- Update runbooks after each incident
- Review procedures quarterly
- Test updated procedures
- Train team on changes

## Related Documentation

- [[checklist|Launch Checklist]]
- [[readiness|Launch Readiness]]
- [[../02-infrastructure/oracle-cloud|Oracle Cloud Setup]]
- [[../02-infrastructure/docker-compose|Docker Configuration]]
- [[../02-infrastructure/monitoring|Monitoring Setup]]
- [[../05-security/checklist|Security Checklist]]

---

**Author:** Kiro (Senior Engineering Auditor)  
**Updated:** December 25, 2025
