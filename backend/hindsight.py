import os
import json
import math
import uuid
from typing import List, Dict, Any, Optional
from dotenv import load_dotenv

# Load env variables
load_dotenv()

class HindsightMemorySystem:
    def __init__(self, db_path: str = None):
        # Hindsight Cloud platform parameters
        self.api_key = os.getenv("HINDSIGHT_API_KEY")
        self.base_url = os.getenv("HINDSIGHT_BASE_URL", "https://api.hindsight.vectorize.io")
        self.bank_id = os.getenv("HINDSIGHT_BANK_ID")
        
        # If API key and bank ID are provided, enable Cloud integration
        self.cloud_mode = bool(self.api_key and self.bank_id)
        
        if self.cloud_mode:
            print(f"Hindsight initialized in CLOUD MODE using bank ID: {self.bank_id} ({self.base_url})")
            try:
                from hindsight_client import Hindsight
                self.client = Hindsight(base_url=self.base_url, api_key=self.api_key)
                
                # Proactively ensure the memory bank exists on the cloud platform
                try:
                    self.client.create_bank(
                        bank_id=self.bank_id,
                        name="Incident Response Memory Bank",
                        background="Holds historical incident experiences, post-mortems, and runbook logs to minimize production downtime MTTR."
                    )
                    print(f"Memory bank '{self.bank_id}' created/verified on Hindsight Cloud.")
                except Exception as bank_err:
                    # Ignore if the bank is already created
                    pass
            except Exception as e:
                print(f"Failed to load hindsight-client: {e}. Falling back to LOCAL MODE.")
                self.cloud_mode = False
        
        # Set up local file-based database fallback
        if db_path is None:
            base_dir = os.path.dirname(os.path.abspath(__file__))
            db_path = os.path.join(base_dir, "database", "hindsight_db.json")
        
        self.db_path = db_path
        self.memories: List[Dict[str, Any]] = []
        self._initialize_db()

    def _initialize_db(self):
        """Creates the database directory and file if they don't exist, and seeds it with initial history."""
        db_dir = os.path.dirname(self.db_path)
        if not os.path.exists(db_dir):
            os.makedirs(db_dir, exist_ok=True)

        if os.path.exists(self.db_path):
            try:
                with open(self.db_path, "r", encoding="utf-8") as f:
                    self.memories = json.load(f)
            except Exception as e:
                print(f"Error loading local Hindsight database: {e}. Reinitializing.")
                self.memories = []
        
        if not self.memories:
            self._seed_database()

    def _seed_database(self):
        """Seeds the local vector database with realistic past incidents (experiences) and runbooks."""
        seed_items = [
            {
                "id": "exp_001",
                "category": "experience",
                "title": "Mitigation of SSH Brute Force on Auth API Gateway",
                "content": "A sudden spike in authentication failure alerts was detected. Over 400 failed SSH logins from IP 198.51.100.12. CPU usage on the Auth Gateway went up to 92%. The incident was resolved by running the 'Block Malicious IP' runbook which added an iptables drop rule for the offending IP. Auth Gateway CPU stabilized at 12% in 3 minutes.",
                "metadata": {
                    "incident_type": "ssh_brute_force",
                    "offending_ip": "198.51.100.12",
                    "service": "auth-gateway",
                    "runbook_id": "rb_001",
                    "success": "true",
                    "resolution_time_sec": "180",
                    "root_cause": "External attacker targeting default port 22 on authentication servers.",
                }
            },
            {
                "id": "exp_002",
                "category": "experience",
                "title": "Database Connection Pool Exhaustion in Production Portal",
                "content": "The Payment Gateway reported 504 Gateway Timeouts. Live metrics showed PostgreSQL connection pool utilization reached 100% capacity (max_connections = 100). The agent investigated active DB processes and found 42 idle-in-transaction connections from a legacy reports daemon. Running the DB Pool Reset runbook killed the idle sessions, re-initialized the Connection Pool, and lowered connection usage to 18%. Service was fully restored.",
                "metadata": {
                    "incident_type": "db_connection_leak",
                    "service": "postgres-db",
                    "runbook_id": "rb_002",
                    "success": "true",
                    "resolution_time_sec": "240",
                    "root_cause": "A reporting microservice failed to close connection cursors inside loop contexts, leaking connection sessions.",
                }
            },
            {
                "id": "exp_003",
                "category": "experience",
                "title": "Out of Memory (OOM) Crash Loop in Order Processing Service",
                "content": "Memory usage on the order microservice container climbed linearly from 300MB to 2GB over a 4-hour period, leading to pod eviction. The agent reviewed application traces and identified a caching array that never evicted stale elements. The temporary resolution was to execute a Graceful Pod Restart and provision an extra replica. The long-term fix was to release memory via clear() calls after processing orders.",
                "metadata": {
                    "incident_type": "api_memory_leak",
                    "service": "order-service",
                    "runbook_id": "rb_003",
                    "success": "true",
                    "resolution_time_sec": "300",
                    "root_cause": "Application-level memory leak caused by global list variable caching orders infinitely without a TTL eviction policy.",
                }
            },
            {
                "id": "exp_004",
                "category": "experience",
                "title": "Rate Limiting Applied During Latency Spike on Checkout Service",
                "content": "Average response latency on Checkout API spiked from 120ms to 4200ms. Throughput jumped by 800% (mostly GET /checkout/validate). Cloudflare metrics showed a single user-agent string sending 500 requests per second. The agent resolved this by enabling Cloudflare Rate Limiting rules (limit 5 req/sec per IP) and dropping all traffic from the malicious ASNs. Service response times returned to normal.",
                "metadata": {
                    "incident_type": "ddos_latency_spike",
                    "service": "checkout-api",
                    "runbook_id": "rb_004",
                    "success": "true",
                    "resolution_time_sec": "150",
                    "root_cause": "Distributed scrape/DDoS attack originating from a cluster of proxy endpoints, exhausting Web Server HTTP threads.",
                }
            },
            {
                "id": "rb_001",
                "category": "runbook",
                "title": "SSH Brute Force Defense Plan",
                "content": "1. Analyze sshd / secure auth logs for failed password attempts.\n2. Identify the IP address with the highest fail count (typically > 50).\n3. Execute firewall drop rule: 'iptables -A INPUT -s <IP> -j DROP'.\n4. Verify CPU and active connection drop.\n5. Log blocked IP address in security logs.",
                "metadata": {"incident_type": "ssh_brute_force"}
            },
            {
                "id": "rb_002",
                "category": "runbook",
                "title": "DB Connection Pool Exhaustion Mitigation",
                "content": "1. Run database activity query: 'SELECT pid, state, query FROM pg_stat_activity WHERE state = \"idle in transaction\"'.\n2. Terminate idle transaction processes: 'SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE state = \"idle in transaction\"'.\n3. Trigger a graceful restart of database service connection pool configurations.\n4. Verify active connection metrics drop below 30%.",
                "metadata": {"incident_type": "db_connection_leak"}
            },
            {
                "id": "rb_003",
                "category": "runbook",
                "title": "Memory Out-Of-Memory Recovery",
                "content": "1. Check container RAM usage: 'docker stats' or Kubernetes heap space.\n2. Trigger a rolling restart of the container service instance to release accumulated leaks.\n3. Spin up an additional container instance replica to distribute API loads.\n4. Set a temporary memory limit rule to prevent system-wide virtualization lockup.",
                "metadata": {"incident_type": "api_memory_leak"}
            },
            {
                "id": "rb_004",
                "category": "runbook",
                "title": "DDoS/Latency Rate Limiting Runbook",
                "content": "1. Analyze HTTP traffic logs for high-frequency source IPs or User-Agents.\n2. Apply Cloudflare WAF rate-limiting rule (default threshold: 10 requests per minute).\n3. Re-route non-essential endpoints to standard caching layers.\n4. Confirm average response latency falls back below 200ms.",
                "metadata": {"incident_type": "ddos_latency_spike"}
            }
        ]

        for item in seed_items:
            item["embedding"] = self._generate_embedding(item["content"] + " " + item["title"])
            self.memories.append(item)
        
        self.save()

    def _generate_embedding(self, text: str) -> List[float]:
        """Generates a vector embedding using OpenAI API if available, or a mock representation."""
        api_key = os.getenv("OPENAI_API_KEY")
        if api_key and not api_key.startswith("your_"):
            try:
                from openai import OpenAI
                client = OpenAI(api_key=api_key)
                response = client.embeddings.create(
                    input=text,
                    model="text-embedding-3-small"
                )
                return response.data[0].embedding
            except Exception as e:
                print(f"Error generating OpenAI embedding: {e}. Falling back to simulation vector.")
        
        return self._generate_simulated_vector(text)

    def _generate_simulated_vector(self, text: str) -> List[float]:
        """Generates a deterministic 1536-dimensional unit vector using string hashing."""
        vector = [0.0] * 1536
        text_lower = text.lower()
        
        for i in range(1536):
            seed = i
            for c in text_lower[i % max(1, len(text_lower)) : (i % max(1, len(text_lower))) + 10]:
                seed = (seed * 31 + ord(c)) & 0xFFFFFFFF
            val = ((seed % 2000) - 1000) / 1000.0
            vector[i] = val
        
        magnitude = math.sqrt(sum(v * v for v in vector))
        if magnitude > 0:
            vector = [v / magnitude for v in vector]
            
        return vector

    def _cosine_similarity(self, vec1: List[float], vec2: List[float]) -> float:
        """Calculates cosine similarity between two vectors."""
        if len(vec1) != len(vec2):
            return 0.0
        dot_product = sum(a * b for a, b in zip(vec1, vec2))
        norm_a = math.sqrt(sum(a * a for a in vec1))
        norm_b = math.sqrt(sum(b * b for b in vec2))
        if norm_a == 0.0 or norm_b == 0.0:
            return 0.0
        return dot_product / (norm_a * norm_b)

    def save(self):
        """Saves current memory bank to local JSON file."""
        if self.cloud_mode:
            return # No-op in cloud mode
        try:
            with open(self.db_path, "w", encoding="utf-8") as f:
                json.dump(self.memories, f, indent=2, ensure_ascii=False)
        except Exception as e:
            print(f"Error saving Hindsight database: {e}")

    def retain(self, title: str, content: str, category: str = "experience", metadata: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Ingests a new memory (Retain operation). Routes to Cloud if configured, else Local."""
        meta = metadata or {}
        meta["title"] = title
        meta["category"] = category

        if self.cloud_mode:
            try:
                combined_content = f"[{category.upper()}] {title}\n\n{content}"
                res = self.client.retain(
                    bank_id=self.bank_id,
                    content=combined_content,
                    metadata={k: str(v) for k, v in meta.items()},  # Cloud metadata values must be strings
                    tags=[category]
                )
                res_dict = res.to_dict() if hasattr(res, "to_dict") else {}
                return {
                    "id": res_dict.get("id") or f"cloud_{uuid.uuid4().hex[:8]}",
                    "category": category,
                    "title": title,
                    "content": content,
                    "metadata": meta
                }
            except Exception as e:
                print(f"Error retaining to Hindsight Cloud: {e}. Falling back to local retention.")

        # Local Database Ingestion
        new_memory = {
            "id": f"{category[:3]}_{uuid.uuid4().hex[:8]}",
            "category": category,
            "title": title,
            "content": content,
            "metadata": meta,
            "embedding": self._generate_embedding(content + " " + title)
        }
        self.memories.append(new_memory)
        self.save()
        
        result = new_memory.copy()
        result.pop("embedding", None)
        return result

    def recall(self, query: str, category: Optional[str] = None, limit: int = 3) -> List[Dict[str, Any]]:
        """Searches for similar memories (Recall operation). Routes to Cloud if configured, else Local."""
        if self.cloud_mode:
            try:
                # Call Hindsight Cloud recall
                res = self.client.recall(
                    bank_id=self.bank_id,
                    query=query,
                    tags=[category] if category else None
                )
                outputs = []
                results_list = res.results if hasattr(res, "results") else []
                for idx, item in enumerate(results_list):
                    item_dict = item.to_dict() if hasattr(item, "to_dict") else {}
                    meta = item_dict.get("metadata") or {}
                    
                    outputs.append({
                        "id": item_dict.get("id"),
                        "category": meta.get("category", category or "experience"),
                        "title": meta.get("title", "Cloud Database Match"),
                        "content": item_dict.get("text", "").replace(f"[{meta.get('category','').upper()}] {meta.get('title','')}\n\n", ""),
                        "metadata": meta,
                        "score": 1.0 - (idx * 0.1)  # Descending ranking representation
                    })
                return outputs[:limit]
            except Exception as e:
                print(f"Error recalling from Hindsight Cloud: {e}. Falling back to local recall.")

        # Local Vector DB Search
        query_vector = self._generate_embedding(query)
        scored_memories = []
        
        for item in self.memories:
            if category and item.get("category") != category:
                continue
                
            similarity = self._cosine_similarity(query_vector, item["embedding"])
            
            item_copy = item.copy()
            item_copy.pop("embedding", None)
            item_copy["score"] = float(similarity)
            scored_memories.append(item_copy)
            
        scored_memories.sort(key=lambda x: x["score"], reverse=True)
        return scored_memories[:limit]

    def reflect(self, experience_id: str, feedback: str) -> Dict[str, Any]:
        """Reflects on previous observations (Reflect operation). Updates context details."""
        if self.cloud_mode:
            try:
                # Cloud reflection is handled by storing the feedback linked to the experience
                self.client.retain(
                    bank_id=self.bank_id,
                    content=f"Reflection Link on {experience_id}: {feedback}",
                    metadata={"category": "reflection", "experience_id": experience_id},
                    tags=["reflection"]
                )
                return {
                    "id": experience_id,
                    "reflection": [feedback],
                    "status": "committed_to_cloud"
                }
            except Exception as e:
                print(f"Error reflecting to Hindsight Cloud: {e}. Falling back to local reflection.")

        # Local Reflection
        for item in self.memories:
            if item["id"] == experience_id:
                if "reflection" not in item:
                    item["reflection"] = []
                item["reflection"].append(feedback)
                
                combined_text = f"{item['content']} {item['title']} Reflection: {feedback}"
                item["embedding"] = self._generate_embedding(combined_text)
                self.save()
                
                result = item.copy()
                result.pop("embedding", None)
                return result
                
        raise ValueError(f"Memory with ID {experience_id} not found.")

    def get_all_memories(self, category: Optional[str] = None) -> List[Dict[str, Any]]:
        """Lists memories from Hindsight. Routes to Cloud if configured, else Local."""
        if self.cloud_mode:
            try:
                # Query list_memories from Cloud
                res = self.client.list_memories(bank_id=self.bank_id, limit=100)
                outputs = []
                items_list = res.items if hasattr(res, "items") else []
                for item in items_list:
                    meta = item.get("metadata") or {}
                    item_category = meta.get("category", item.get("type", "experience"))
                    if category and item_category != category:
                        continue
                        
                    clean_content = item.get("text", "")
                    prefix = f"[{item_category.upper()}] {meta.get('title','')}\n\n"
                    if clean_content.startswith(prefix):
                        clean_content = clean_content[len(prefix):]
                        
                    outputs.append({
                        "id": item.get("id"),
                        "category": item_category,
                        "title": meta.get("title", "Cloud Knowledge Asset"),
                        "content": clean_content,
                        "metadata": meta,
                        "reflection": item.get("reflection", [])
                    })
                return outputs
            except Exception as e:
                print(f"Error listing memories from Hindsight Cloud: {e}. Falling back to local.")

        # Local List
        outputs = []
        for item in self.memories:
            if category and item.get("category") != category:
                continue
            item_copy = item.copy()
            item_copy.pop("embedding", None)
            outputs.append(item_copy)
        return outputs
