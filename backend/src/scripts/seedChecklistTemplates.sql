INSERT INTO DC_ChecklistTemplates
  (project_type, step_number, stage, task_description, assignee_role)
SELECT templates.project_type, templates.step_number, templates.stage, templates.task_description, templates.assignee_role
FROM (VALUES
    ('IMPLEMENTATION_SERVER', 1, 'PRE_CHECKS', N'Verify rack power distribution (PDU A/B redundancy) and rack unit (RU) rail spacing.', 'SECONDARY'),
    ('IMPLEMENTATION_SERVER', 2, 'PRE_CHECKS', N'Allocate DC Subnets, reserve static host IP in IPAM, and configure iDRAC/iLO static management.', 'SECONDARY'),
    ('IMPLEMENTATION_SERVER', 3, 'IMPLEMENTATION', N'Mount server chassis into rack rails and cable dual 25G uplinks and iDRAC/iLO cables.', 'SECONDARY'),
    ('IMPLEMENTATION_SERVER', 4, 'IMPLEMENTATION', N'Deploy OS / Hypervisor base image, configure RAID arrays, and join DC domain.', 'LEAD'),
    ('IMPLEMENTATION_SERVER', 5, 'POST_VERIFICATION', N'Conduct failover benchmark, verify telemetry in Grafana/Zabbix, and register in DC asset inventory.', 'LEAD'),
    ('IMPLEMENTATION_APPLICATION', 1, 'PRE_CHECKS', N'Verify container / VM host resources, allocate persistent storage volumes, and review architecture plan.', 'SECONDARY'),
    ('IMPLEMENTATION_APPLICATION', 2, 'PRE_CHECKS', N'Allocate application virtual IPs (VIPs), ingress SSL certificates, and DNS records.', 'SECONDARY'),
    ('IMPLEMENTATION_APPLICATION', 3, 'IMPLEMENTATION', N'Deploy core application cluster pods/services, database instances, and configure environment variables.', 'LEAD'),
    ('IMPLEMENTATION_APPLICATION', 4, 'IMPLEMENTATION', N'Configure load balancer ingress health monitors and integrate monitoring endpoints.', 'SECONDARY'),
    ('IMPLEMENTATION_APPLICATION', 5, 'POST_VERIFICATION', N'Execute end-to-end integration test suite, verify error logs, and complete handover to app team.', 'LEAD'),
    ('IMPLEMENTATION_NETWORK', 1, 'PRE_CHECKS', N'Review DC network topology design, allocate Autonomous System Numbers (ASN), and reserve VLAN blocks.', 'SECONDARY'),
    ('IMPLEMENTATION_NETWORK', 2, 'PRE_CHECKS', N'Inspect core fiber optical pathways and verify optical power budget (dBm) on all transceivers.', 'SECONDARY'),
    ('IMPLEMENTATION_NETWORK', 3, 'IMPLEMENTATION', N'Deploy spine-leaf core network links, configure BGP EVPN/VXLAN overlay, and configure VRF segmentation.', 'LEAD'),
    ('IMPLEMENTATION_NETWORK', 4, 'IMPLEMENTATION', N'Apply firewall policies, access control lists (ACLs), and configure upstream border gateway peering.', 'LEAD'),
    ('IMPLEMENTATION_NETWORK', 5, 'POST_VERIFICATION', N'Verify MTU 9216 jumbo frames, execute route convergence stress test, and validate zero packet loss.', 'LEAD'),
    ('IMPLEMENTATION_SWITCH', 1, 'PRE_CHECKS', N'Inspect rack RU location, verify redundant A/B PDU power receptacles, and review switch port map.', 'SECONDARY'),
    ('IMPLEMENTATION_SWITCH', 2, 'IMPLEMENTATION', N'Install Top-of-Rack (ToR) switch into rack rails, connect redundant power supplies, and connect management console.', 'SECONDARY'),
    ('IMPLEMENTATION_SWITCH', 3, 'IMPLEMENTATION', N'Push baseline NOS configuration, configure VLAN trunks, LACP port-channels, and enable SSH/SNMP.', 'LEAD'),
    ('IMPLEMENTATION_SWITCH', 4, 'POST_VERIFICATION', N'Validate LACP port-channel status, verify zero CRC error counters, and archive backup config to TFTP.', 'LEAD'),
    ('IMPLEMENTATION_WIRELESS', 1, 'PRE_CHECKS', N'Verify PoE+ power budget on distribution switches, configure DHCP option 43 for WLC discovery, and assign AP VLAN.', 'SECONDARY'),
    ('IMPLEMENTATION_WIRELESS', 2, 'IMPLEMENTATION', N'Mount enterprise Wi-Fi APs across data center hall ceiling struts and connect shielded Cat6A cabling drops.', 'SECONDARY'),
    ('IMPLEMENTATION_WIRELESS', 3, 'IMPLEMENTATION', N'Authorize APs on Wireless LAN Controller (WLC), assign RF groups, and broadcast secure DC management SSIDs.', 'LEAD'),
    ('IMPLEMENTATION_WIRELESS', 4, 'POST_VERIFICATION', N'Conduct 5GHz/6GHz RF spectrum walk-test, verify client seamless roaming, and ensure 100% floor coverage.', 'LEAD'),
    ('IMPLEMENTATION_CABLE_WORK', 1, 'PRE_CHECKS', N'Inspect overhead cable basket pathways, verify fiber bend radius limits, and review rack-to-rack interconnect matrix.', 'SECONDARY'),
    ('IMPLEMENTATION_CABLE_WORK', 2, 'IMPLEMENTATION', N'Pull OM4/OS2 MPO trunk cables along overhead trays and route through vertical rack cable managers.', 'SECONDARY'),
    ('IMPLEMENTATION_CABLE_WORK', 3, 'IMPLEMENTATION', N'Terminate trunk cables into high-density fiber patch panels and dress patch cords with reusable Velcro.', 'SECONDARY'),
    ('IMPLEMENTATION_CABLE_WORK', 4, 'POST_VERIFICATION', N'Perform Fluke OTDR optical loss testing (< 0.3 dB target), verify ANSI/TIA-606 label tags, and update cable database.', 'LEAD'),
    ('SERVER_UPGRADE', 1, 'PRE_CHECKS', N'Take full VM snapshots / SQL backup and confirm secondary replica takes over workload.', 'LEAD'),
    ('SERVER_UPGRADE', 2, 'IMPLEMENTATION', N'Gracefully power down server, slide out chassis, and install RAM DIMMs / NVMe SSD drives.', 'SECONDARY'),
    ('SERVER_UPGRADE', 3, 'POST_VERIFICATION', N'Power up, verify new hardware in BIOS / OS, conduct memory burn-in tests, and re-join cluster.', 'LEAD'),
    ('UPGRADE_APPLICATION', 1, 'PRE_CHECKS', N'Export full application database dump, create VM snapshot, and put application into maintenance mode.', 'SECONDARY'),
    ('UPGRADE_APPLICATION', 2, 'IMPLEMENTATION', N'Execute software package upgrade, run database schema migration scripts, and update application configuration.', 'LEAD'),
    ('UPGRADE_APPLICATION', 3, 'POST_VERIFICATION', N'Perform API smoke tests, verify database query latency benchmarks, and restore production traffic.', 'LEAD'),
    ('NETWORK_UPGRADE', 1, 'PRE_CHECKS', N'Export current running-config, VLAN database, and BGP/OSPF routing tables to TFTP.', 'SECONDARY'),
    ('NETWORK_UPGRADE', 2, 'PRE_CHECKS', N'Inspect fiber patch cables with OTDR/fiber scope and verify light levels (dBm).', 'SECONDARY'),
    ('NETWORK_UPGRADE', 3, 'IMPLEMENTATION', N'Perform switch hardware replacement / port-channel 100G uplink recabling.', 'SECONDARY'),
    ('NETWORK_UPGRADE', 4, 'IMPLEMENTATION', N'Apply new switch fabric config and verify LACP trunk negotiation.', 'LEAD'),
    ('NETWORK_UPGRADE', 5, 'POST_VERIFICATION', N'Ping test gateway, verify zero packet loss, validate MTU 9216 jumbo frames.', 'LEAD'),
    ('SWITCH_UPGRADE', 1, 'PRE_CHECKS', N'Verify target firmware / NOS SHA-256 hash against vendor security bulletin advisory.', 'SECONDARY'),
    ('SWITCH_UPGRADE', 2, 'IMPLEMENTATION', N'Initiate staged switch upgrade via iDRAC/iLO or Switch CLI (ISSU non-disruptive where supported).', 'LEAD'),
    ('SWITCH_UPGRADE', 3, 'POST_VERIFICATION', N'Confirm successful firmware build number and clear all hardware alert warnings.', 'LEAD'),
    ('UPGRADE_WIRELESS', 1, 'PRE_CHECKS', N'Backup Wireless LAN Controller (WLC) configuration and verify AP firmware compatibility matrix.', 'SECONDARY'),
    ('UPGRADE_WIRELESS', 2, 'IMPLEMENTATION', N'Initiate rolling AP pre-download and reboot sequence on secondary WLC controller.', 'LEAD'),
    ('UPGRADE_WIRELESS', 3, 'POST_VERIFICATION', N'Confirm all APs re-join controller, verify client throughput benchmarks, and clear any RF alarms.', 'LEAD'),
    ('UPGRADE_CABLE_WORK', 1, 'PRE_CHECKS', N'Audit existing OM3 fiber trunks, stage new OM4/OS2 MPO high-speed trunks, and clean optical transceivers.', 'SECONDARY'),
    ('UPGRADE_CABLE_WORK', 2, 'IMPLEMENTATION', N'Replace aging fiber patch leads with low-loss armored cords and dress into vertical wire ducts.', 'SECONDARY'),
    ('UPGRADE_CABLE_WORK', 3, 'POST_VERIFICATION', N'Verify 100G link synchronization, check zero optical frame drops, and document new cable paths.', 'LEAD'),
    ('MAINTENANCE_SERVER', 1, 'PRE_CHECKS', N'Migrate active VMs / failover DB to redundant node and confirm host is safely in maintenance mode.', 'SECONDARY'),
    ('MAINTENANCE_SERVER', 2, 'IMPLEMENTATION', N'Slide out chassis on rails, clean HEPA air baffles and heat sinks, and inspect redundant PSU fans.', 'SECONDARY'),
    ('MAINTENANCE_SERVER', 3, 'POST_VERIFICATION', N'Power on server, run vendor diagnostic self-test, verify normal thermal levels, and exit maintenance mode.', 'LEAD'),
    ('MAINTENANCE_APPLICATION', 1, 'PRE_CHECKS', N'Audit license entitlement keys, verify current database fragmentation, and review performance logs.', 'SECONDARY'),
    ('MAINTENANCE_APPLICATION', 2, 'IMPLEMENTATION', N'Apply subscription license renewals, execute database vacuum/re-index, and rotate stale audit logs.', 'LEAD'),
    ('MAINTENANCE_APPLICATION', 3, 'POST_VERIFICATION', N'Confirm valid license status in portal, verify app latency SLA, and ensure all services green.', 'LEAD'),
    ('MAINTENANCE_NETWORK', 1, 'PRE_CHECKS', N'Inspect BGP neighbor status, check interface CRC error counters, and backup running configurations.', 'SECONDARY'),
    ('MAINTENANCE_NETWORK', 2, 'IMPLEMENTATION', N'Clean fiber optic connectors with one-click cleaner, test redundant uplink failover, and clear error counters.', 'SECONDARY'),
    ('MAINTENANCE_NETWORK', 3, 'POST_VERIFICATION', N'Conduct latency and ping sweeps across all core gateways and confirm zero packet drops.', 'LEAD'),
    ('MAINTENANCE_SWITCH', 1, 'PRE_CHECKS', N'Save running-config, verify dual-homed servers on secondary ToR switch, and check chassis temperature sensors.', 'SECONDARY'),
    ('MAINTENANCE_SWITCH', 2, 'IMPLEMENTATION', N'Perform simulated dual PSU power-failover test, clean switch air filters, and execute scheduled reload if needed.', 'SECONDARY'),
    ('MAINTENANCE_SWITCH', 3, 'POST_VERIFICATION', N'Verify all trunk links and port-channels restore cleanly and check that log buffer has no hardware warnings.', 'LEAD'),
    ('MAINTENANCE_WIRELESS', 1, 'PRE_CHECKS', N'Review DC hall RF noise floor telemetry, AP client count distribution, and check for rogue Wi-Fi signals.', 'SECONDARY'),
    ('MAINTENANCE_WIRELESS', 2, 'IMPLEMENTATION', N'Recalibrate Dynamic Channel Assignment (DCA), adjust AP transmit power levels, and inspect AP physical mounts.', 'SECONDARY'),
    ('MAINTENANCE_WIRELESS', 3, 'POST_VERIFICATION', N'Validate RF SNR > 25dB in all server rows, test technician laptop roam, and archive RF survey report.', 'LEAD'),
    ('MAINTENANCE_CABLE_WORK', 1, 'PRE_CHECKS', N'Audit overhead and underfloor cable slack, check for pinch points, and inspect patch cord strain relief boots.', 'SECONDARY'),
    ('MAINTENANCE_CABLE_WORK', 2, 'IMPLEMENTATION', N'Re-dress messy cable bunches with reusable Velcro wraps, replace frayed patch cords, and retag faded labels.', 'SECONDARY'),
    ('MAINTENANCE_CABLE_WORK', 3, 'POST_VERIFICATION', N'Perform spot OTDR loss checks on recabled circuits, ensure rack door clears cabling, and update labeling records.', 'LEAD'),
    ('DEFAULT', 1, 'PRE_CHECKS', N'Complete pre-change verification and safety checks.', 'LEAD'),
    ('DEFAULT', 2, 'IMPLEMENTATION', N'Execute work order as per technical specification.', 'LEAD'),
    ('DEFAULT', 3, 'POST_VERIFICATION', N'Perform post-implementation health checks and sign off.', 'LEAD')
) AS templates(project_type, step_number, stage, task_description, assignee_role)
WHERE NOT EXISTS (
  SELECT 1
  FROM DC_ChecklistTemplates existing
  WHERE existing.project_type = templates.project_type
    AND existing.step_number = templates.step_number
);

INSERT INTO DC_ChecklistTemplates
  (project_type, step_number, stage, task_description, assignee_role)
SELECT aliases.target_type, template.step_number, template.stage, template.task_description, template.assignee_role
FROM (VALUES
  ('IMPLEMENTATION_APPLICATION', 'APPLICATION_IMPLEMENTATION'),
  ('SERVER_UPGRADE', 'UPGRADE_SERVER'),
  ('NETWORK_UPGRADE', 'UPGRADE_NETWORK'),
  ('SWITCH_UPGRADE', 'UPGRADE_SWITCH'),
  ('SWITCH_UPGRADE', 'FIRMWARE_UPGRADE'),
  ('MAINTENANCE_APPLICATION', 'LICENSE_UPDATE')
) AS aliases(source_type, target_type)
INNER JOIN DC_ChecklistTemplates template ON template.project_type = aliases.source_type
WHERE NOT EXISTS (
  SELECT 1
  FROM DC_ChecklistTemplates existing
  WHERE existing.project_type = aliases.target_type
    AND existing.step_number = template.step_number
);
