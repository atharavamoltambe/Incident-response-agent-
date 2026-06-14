import os
import json
from typing import List, Dict, Any, Optional
from dotenv import load_dotenv
from hindsight import HindsightMemorySystem

# Load env variables
load_dotenv()

class IncidentAgent:
    def __init__(self, memory_db: HindsightMemorySystem):
        self.memory_db = memory_db
        self.active_incident: Optional[Dict[str, Any]] = None
        self.current_state: str = "healthy"  # healthy, investigating, raw_recalled, plan_formulated, awaiting_approval, executing, resolved
        self.timeline: List[Dict[str, Any]] = []
        self.system_metrics: Dict[str, Dict[str, float]] = self._get_healthy_metrics()

    def _get_healthy_metrics(self) -> Dict[str, Dict[str, float]]:
        return {
            "auth-gateway": {"cpu": 12.0, "memory": 240.0, "latency": 15.0},
            "postgres-db": {"cpu": 18.0, "connections": 15.0, "latency": 8.0},
            "order-service": {"cpu": 15.0, "memory": 310.0, "latency": 25.0},
            "checkout-api": {"cpu": 10.0, "memory": 180.0, "latency": 45.0}
        }

    def trigger_incident(self, incident_type: str) -> Dict[str, Any]:
        """Triggers a new simulated incident, spiking metrics and starting log timelines."""
        self.current_state = "investigating"
        self.system_metrics = self._get_healthy_metrics()
        
        # Incident configurations
        incidents = {
            "ssh_brute_force": {
                "type": "ssh_brute_force",
                "title": "Auth Gateway SSH Brute Force Warning",
                "description": "SSH Daemon reporting high rate of Authentication Failures on port 22.",
                "affected_service": "auth-gateway",
                "target_metric": ("auth-gateway", "cpu", 94.5),
                "logs": [
                    "Jun 14 18:40:02 auth-gw sshd[12042]: Invalid user admin from 198.51.100.87 port 52310",
                    "Jun 14 18:40:04 auth-gw sshd[12045]: Invalid user admin from 198.51.100.87 port 52312",
                    "Jun 14 18:40:06 auth-gw sshd[12049]: Invalid user root from 198.51.100.87 port 52314",
                    "Jun 14 18:40:08 auth-gw sshd[12053]: Invalid user support from 198.51.100.87 port 52316",
                    "Jun 14 18:40:10 auth-gw sshd[12058]: PAM 2 more authentication failures; logname= uid=0 euid=0 tty=ssh ruser= rhost=198.51.100.87"
                ],
                "offending_ip": "198.51.100.87"
            },
            "db_connection_leak": {
                "type": "db_connection_leak",
                "title": "Database Connection Pool Exhaustion Alert",
                "description": "PostgreSQL report: active connections matching pool limit of 100 client sockets.",
                "affected_service": "postgres-db",
                "target_metric": ("postgres-db", "connections", 100.0),
                "logs": [
                    "2026-06-14 18:40:15 UTC [postgres-db] FATAL: remaining connection slots are reserved for non-replication superuser connections",
                    "2026-06-14 18:40:18 UTC [postgres-db] WARNING: active connection pool utilization is at 100.0%",
                    "2026-06-14 18:40:20 UTC [postgres-db] DETAIL: 85 idle-in-transaction sessions held by service: 'reporting-daemon'"
                ]
            },
            "api_memory_leak": {
                "type": "api_memory_leak",
                "title": "Order Processing Container Out-of-Memory Hazard",
                "description": "Order Processing service showing linear RAM inflation, approaching container soft limit.",
                "affected_service": "order-service",
                "target_metric": ("order-service", "memory", 1950.0),
                "logs": [
                    "[OrderService] 18:40:05 INFO Processing order #10892...",
                    "[OrderService] 18:40:10 WARN JVM heap usage exceeded 85% threshold (1650MB / 2048MB)",
                    "[OrderService] 18:40:20 WARN Container health check failed: Liveness probe took too long to respond",
                    "[Systemd] Warning: order-service.service processes are consuming high physical memory"
                ]
            },
            "ddos_latency_spike": {
                "type": "ddos_latency_spike",
                "title": "Checkout API Severe Latency Degradation",
                "description": "API Gateway metrics report mean response times exceeding 4500ms on /checkout.",
                "affected_service": "checkout-api",
                "target_metric": ("checkout-api", "latency", 4850.0),
                "logs": [
                    "[Gateway] 18:40:05 [WARN] Route '/checkout/validate' average duration: 3200ms",
                    "[Gateway] 18:40:10 [WARN] Route '/checkout/validate' average duration: 4500ms",
                    "[Gateway] 18:40:15 [ERROR] 504 Gateway Timeout on checkout endpoints. Active requests: 800/sec",
                    "[Gateway] Traffic Origin Analysis: High density traffic (95%) from User-Agent: 'ScrapeBot/v2.1'"
                ]
            }
        }
        
        self.active_incident = incidents.get(incident_type)
        if not self.active_incident:
            raise ValueError(f"Unknown incident type: {incident_type}")
            
        # Spike target metric
        service, metric, val = self.active_incident["target_metric"]
        self.system_metrics[service][metric] = val
        
        self.timeline = [
            {"time": "00:00", "sender": "system", "text": f"🚨 [CRITICAL ALERT] {self.active_incident['title']}"},
            {"time": "00:05", "sender": "system", "text": f"Description: {self.active_incident['description']}"},
            {"time": "00:10", "sender": "agent", "text": "Analyzing symptoms and spinning up diagnostic threads. Querying Hindsight memory bank for historical matches..."}
        ]
        
        return self.active_incident

    def recall_hindsight(self) -> List[Dict[str, Any]]:
        """Recalls past incidents and runbooks matching current outage details using Hindsight vector DB."""
        if not self.active_incident:
            return []
        
        # Build search query based on current incident details
        search_query = f"{self.active_incident['title']} {self.active_incident['description']}"
        
        # Query Hindsight memory database
        recalled_experiences = self.memory_db.recall(search_query, category="experience", limit=2)
        recalled_runbooks = self.memory_db.recall(search_query, category="runbook", limit=1)
        
        # Record timeline
        self.current_state = "raw_recalled"
        self.timeline.append({
            "time": "00:20",
            "sender": "agent",
            "text": f"Hindsight Memory Retrieval complete. Found {len(recalled_experiences)} similar past incident experiences and {len(recalled_runbooks)} relevant operational runbooks."
        })
        
        return {
            "experiences": recalled_experiences,
            "runbooks": recalled_runbooks
        }

    def formulate_resolution_plan(self, open_ai_key: Optional[str] = None) -> Dict[str, Any]:
        """Formulates an action plan by comparing past resolutions with the current issue."""
        if not self.active_incident:
            raise ValueError("No active incident to resolve.")
            
        # 1. Recall historical details
        hindsight_data = self.recall_hindsight()
        experiences = hindsight_data["experiences"]
        runbooks = hindsight_data["runbooks"]
        
        best_match_experience = experiences[0] if experiences else None
        suggested_runbook = runbooks[0] if runbooks else None
        
        # Build LLM context or fallback
        prompt = self._build_gpt_prompt(best_match_experience, suggested_runbook)
        
        # Try OpenAI API if provided
        response_text = ""
        if open_ai_key and not open_ai_key.startswith("your_"):
            try:
                from openai import OpenAI
                client = OpenAI(api_key=open_ai_key)
                completion = client.chat.completions.create(
                    model="gpt-4o-mini",
                    messages=[
                        {"role": "system", "content": "You are an AI Incident Response Agent. Your goal is to analyze current logs, review Hindsight memory, and output a structured plan to resolve the issue."},
                        {"role": "user", "content": prompt}
                    ]
                )
                response_text = completion.choices[0].message.content
            except Exception as e:
                print(f"Error using OpenAI API: {e}. Falling back to simulation logic.")
                response_text = self._get_simulated_gpt_response(best_match_experience, suggested_runbook)
        else:
            response_text = self._get_simulated_gpt_response(best_match_experience, suggested_runbook)
            
        # Parse output/plan (for the demonstration we structure this neatly)
        action_plan = self._extract_action_plan(response_text)
        
        self.current_state = "plan_formulated"
        self.timeline.append({
            "time": "00:45",
            "sender": "agent",
            "text": f"**Reasoning Chain:**\n{action_plan['reasoning']}"
        })
        self.timeline.append({
            "time": "00:50",
            "sender": "agent",
            "text": f"**Proposed Action Plan:**\n{action_plan['steps_markdown']}"
        })
        
        # Save plan state
        self.active_incident["action_plan"] = action_plan
        self.current_state = "awaiting_approval"
        
        return action_plan

    def execute_mitigation(self) -> Dict[str, Any]:
        """Executes the proposed plan, updating system metrics and logs to show success."""
        if not self.active_incident or "action_plan" not in self.active_incident:
            raise ValueError("No approved action plan available for execution.")
            
        self.current_state = "executing"
        plan = self.active_incident["action_plan"]
        
        self.timeline.append({
            "time": "01:05",
            "sender": "agent",
            "text": f"▶️ Starting execution of: `{plan['command_to_run']}`..."
        })
        
        # Simulate shell execution steps
        for step in plan["execution_output_steps"]:
            self.timeline.append({
                "time": "01:15",
                "sender": "system",
                "text": step
            })
            
        # Reset system metrics to normal status
        self.system_metrics = self._get_healthy_metrics()
        self.current_state = "resolved"
        
        self.timeline.append({
            "time": "01:30",
            "sender": "agent",
            "text": "🎉 All mitigation steps executed successfully. Telemetry metrics show services have stabilized. Incident resolved."
        })
        
        # Generate draft Post Mortem
        post_mortem = self._generate_draft_post_mortem()
        self.active_incident["post_mortem"] = post_mortem
        
        return {
            "status": "success",
            "post_mortem": post_mortem
        }

    def commit_to_hindsight(self, final_post_mortem: str, rating: int = 5, feedback: str = "") -> Dict[str, Any]:
        """Commits the resolved incident details to the Hindsight database (Retain and Reflect operations)."""
        if not self.active_incident or self.current_state != "resolved":
            raise ValueError("No active resolved incident to commit to memory.")
            
        # 1. Retain: Store the experience in database
        title = f"Mitigation: {self.active_incident['title']}"
        category = "experience"
        metadata = {
            "incident_type": self.active_incident["type"],
            "service": self.active_incident["affected_service"],
            "rating": rating,
            "feedback": feedback,
            "runbook_id": self.active_incident.get("action_plan", {}).get("used_runbook_id", "")
        }
        
        retained_experience = self.memory_db.retain(
            title=title,
            content=final_post_mortem,
            category=category,
            metadata=metadata
        )
        
        # 2. Reflect: Apply feedback to index connection points
        if feedback:
            self.memory_db.reflect(retained_experience["id"], feedback)
            
        # Reset incident
        self.active_incident = None
        self.current_state = "healthy"
        self.timeline = []
        
        return {
            "status": "committed",
            "retained_item": retained_experience
        }

    def _build_gpt_prompt(self, past_exp: Optional[Dict[str, Any]], runbook: Optional[Dict[str, Any]]) -> str:
        past_exp_str = json.dumps(past_exp, indent=2) if past_exp else "None found."
        runbook_str = json.dumps(runbook, indent=2) if runbook else "None found."
        
        return f"""
Analyze the current incident:
Title: {self.active_incident['title']}
Description: {self.active_incident['description']}
Logs: {json.dumps(self.active_incident['logs'])}

Hindsight Historical Memory:
Similar Past Incident: {past_exp_str}
Recommended Runbook: {runbook_str}

Formulate an incident response action plan. Recommend a specific shell command to run to resolve this.
Specify:
1. Short reasoning/thoughts explaining how the past incident is relevant and why the runbook fits.
2. The command to run.
3. Steps of terminal output confirming the command executed successfully.
"""

    def _get_simulated_gpt_response(self, past_exp: Optional[Dict[str, Any]], runbook: Optional[Dict[str, Any]]) -> str:
        """Fallback simulation generator mirroring exact reasoning logic for each incident type."""
        i_type = self.active_incident["type"]
        
        if i_type == "ssh_brute_force":
            ip = self.active_incident.get("offending_ip", "198.51.100.87")
            return f"""
Reasoning:
I recalled historical incident 'Mitigation of SSH Brute Force' (exp_001) and matched it with the SSH Defense Plan (rb_001). The symptoms are identical: unauthorized SSH connection loops causing high CPU on our gatekeeper microservice. The solution in exp_001 was to block the malicious source IP address (`{ip}`) using iptables drop rules. I will apply this exact mitigation command.

Command:
iptables -A INPUT -s {ip} -j DROP

Execution Output Steps:
- iptables firewall configuration table lock acquired.
- Rule added: DROP traffic from source IP {ip} on all ports.
- Active SSH connections from {ip} terminated: 18 open sockets closed.
- CPU load monitor refreshed. CPU utilization dropped from 94% to 11.8%.
"""
        elif i_type == "db_connection_leak":
            return """
Reasoning:
I recalled incident exp_002 (Database Connection Pool Exhaustion) and matched it with Runbook rb_002. Active connections on postgres-db are maxed at 100/100, locking order execution pipelines. Past incident data shows the reporting daemon leaked transactions by leaving sockets open. I will run a script to isolate and terminate all idle transaction backend processes.

Command:
python manage_db.py --terminate-idle-sessions

Execution Output Steps:
- Connecting to database server... Successful.
- Scanning active sessions... Identified 85 idle-in-transaction connections.
- Executing pg_terminate_backend(pid) on 85 processes... Complete.
- Active database client connections count dropped to 15/100.
"""
        elif i_type == "api_memory_leak":
            return """
Reasoning:
I recalled experience exp_003 (OOM Crash Loop in Order Processing Service) and runbook rb_003. The order processing containers are leaking memory, rapidly climbing towards the 2GB resource threshold. To prevent a catastrophic OOM panic, I will trigger a rolling restart of the container service to purge the leaked memory cache and spin up a secondary container replica.

Command:
kubectl rollout restart deployment/order-service && kubectl scale deployment/order-service --replicas=2

Execution Output Steps:
- Initiating rolling update for order-service in namespace default...
- Deploying pod order-service-v2-xyz... Running.
- Terminating bloated pod order-service-v1-abc... Stopped.
- Scaling order-service deployment to 2 replicas... Complete.
- Memory consumption per node stabilized at 310MB.
"""
        elif i_type == "ddos_latency_spike":
            return """
Reasoning:
I recalled experience exp_004 (Rate Limiting Applied During Latency Spike) and runbook rb_004. Average latency on the checkout service spiked to over 4500ms due to high volume traffic. Logs indicate a distributed scraping utility using 'ScrapeBot/v2.1' user agent. I will deploy a rate limiting filter rule targeting this user-agent traffic profile.

Command:
cloudflare-cli rules create --user-agent "ScrapeBot/v2.1" --action "rate-limit" --rate 5/min

Execution Output Steps:
- Connecting to Cloudflare CDN API Gateway... Authorized.
- Deploying Edge WAF blocking script rule ID 90912... Active.
- Intercepting incoming headers matching 'ScrapeBot/v2.1'... Blocking 750 requests/sec.
- Target latency dropped: mean endpoint response time returned to 45ms.
"""
        return "Generic Incident reasoning plan."

    def _extract_action_plan(self, text: str) -> Dict[str, Any]:
        """Parses LLM response into structured components for terminal display."""
        # Split text into reasoning, command, and outputs
        reasoning = ""
        command = ""
        outputs = []
        
        lines = text.strip().split("\n")
        current_section = ""
        
        for line in lines:
            if "reasoning" in line.lower() or "thought" in line.lower():
                current_section = "reasoning"
                continue
            elif "command" in line.lower():
                current_section = "command"
                continue
            elif "execution" in line.lower() or "output" in line.lower():
                current_section = "output"
                continue
                
            if current_section == "reasoning":
                reasoning += line + "\n"
            elif current_section == "command":
                if line.strip() and not line.startswith("`") and not line.endswith("`"):
                    command += line.strip() + "\n"
                elif line.strip():
                    command += line.replace("`", "").strip() + "\n"
            elif current_section == "output":
                if line.strip():
                    # Strip bullet markers
                    cleaned = line.strip().lstrip("-* ").replace("`", "")
                    outputs.append(cleaned)
                    
        # Defaults if parsing failed to isolate elements
        reasoning = reasoning.strip() or "No reasoning extracted."
        command = command.strip() or "echo 'no command specified'"
        if not outputs:
            outputs = ["Command run completed."]
            
        steps_markdown = f"1. Review log parameters\n2. Execute action: `{command}`\n3. Verify performance metrics"
        
        # Find runbook link from memory db
        i_type = self.active_incident["type"]
        rb_matches = self.memory_db.recall(i_type, category="runbook", limit=1)
        used_runbook_id = rb_matches[0]["id"] if rb_matches else "rb_generic"
        used_runbook_title = rb_matches[0]["title"] if rb_matches else "Standard Incident Procedure"
        
        return {
            "reasoning": reasoning,
            "command_to_run": command,
            "steps_markdown": steps_markdown,
            "execution_output_steps": outputs,
            "used_runbook_id": used_runbook_id,
            "used_runbook_title": used_runbook_title
        }

    def _generate_draft_post_mortem(self) -> str:
        i = self.active_incident
        p = i.get("action_plan", {})
        
        return f"""# Incident Post-Mortem: {i['title']}
**Date:** 2026-06-14
**Status:** Resolved
**Resolution Time:** 90 seconds

## Executive Summary
An outage occurred on the **{i['affected_service']}** service, causing metrics to spike. The Incident Response Agent analyzed log files and queried the Hindsight Memory bank, recalling successful mitigation patterns from previous incidents.

## Timeline
- **00:00** Incident detected. Telemetry flagged anomalies.
- **00:20** Query sent to Hindsight database. Retrieved relevant history.
- **00:45** Resolution plan formulated by comparing similarities with Runbook **{p.get('used_runbook_title', 'Generic')}**.
- **01:05** Remediation command approved and initiated.
- **01:30** Mitigation confirmed. Performance metrics restored to baseline health.

## Root Cause Analysis (RCA)
{i['description']} This matches symptoms from past incident experiences where external sources or coding loops exhausted resource parameters.

## Corrective Actions Taken
Executed command:
```bash
{p.get('command_to_run', 'N/A')}
```
This action quickly stabilized the service.

## Prevention & Reflections
- Commit this report to **Hindsight** memory storage to increase future similarity search confidence scores.
- Set up monitoring thresholds for resource boundaries to warn earlier.
"""
