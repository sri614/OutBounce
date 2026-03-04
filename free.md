
Here's the honest answer:                                                                                                                                                                                                                   
  ---                                                                                                                  
  Can We Build This for FREE (HubSpot Users Only)?                                                                                                                                                                                            
  Short Answer: Partially yes, partially no.                                                                           
                                                                                                                       
  Here's what costs $0 and what cannot be free:                                                                                                                                                                                                 ---                                                                                                                    What's FREE                                                                                                            Component: Verification Engine Code                                                                                  
  How: Use https://github.com/reacherhq/check-if-email-exists (open-source, Rust) or build our own
  Cost: $0
  ────────────────────────────────────────
  Component: Syntax/Disposable/DNS checks
  How: Pure code, no external service needed
  Cost: $0
  ────────────────────────────────────────
  Component: HubSpot API access
  How: HubSpot free CRM gives API access to contacts (up to 1M contacts)
  Cost: $0
  ────────────────────────────────────────
  Component: Database
  How: Neon PostgreSQL / Supabase free tier
  Cost: $0
  ────────────────────────────────────────
  Component: Cache
  How: Upstash Redis free tier
  Cost: $0
  ────────────────────────────────────────
  Component: Frontend hosting
  How: Vercel / Cloudflare Pages free tier
  Cost: $0
  ────────────────────────────────────────
  Component: Disposable domain list
  How: https://github.com/disposable-email-domains/disposable-email-domains with 30K+ domains
  Cost: $0
  What CANNOT Be Free
  ┌────────────────────┬───────────────────────────────────────────────────────────────────────┬──────────────────────┐
  │     Component      │                                  Why                                  │     Minimum Cost     │
  ├────────────────────┼───────────────────────────────────────────────────────────────────────┼──────────────────────┤
  │ A server with port │ Your home ISP / Vercel / AWS Lambda blocks port 25. You MUST have a   │ ~$4-12/month         │
  │  25 open           │ VPS with outbound port 25 open to do SMTP checks.                     │ (Hetzner, OVH)       │
  ├────────────────────┼───────────────────────────────────────────────────────────────────────┼──────────────────────┤
  │ IP reputation      │ If you use 1 IP and verify thousands of emails, it WILL get           │ $4-50/month          │
  │                    │ blacklisted. You need at least a few clean IPs.                       │                      │
  └────────────────────┴───────────────────────────────────────────────────────────────────────┴──────────────────────┘
  The absolute minimum cost = ~$4/month (one cheap VPS with port 25 open)

  ---
  The Real Problem: Scale on a Single Free/Cheap IP

  With 1 IP address, here's the reality:

  Gmail:    ~50-100 checks/hour before throttling
  Yahoo:    ~30-50 checks/hour before blocking
  Outlook:  ~50-100 checks/hour before rate limiting
  Others:   ~200-500 checks/hour

  So with 1 IP, you can verify roughly 200-500 emails/hour across mixed providers. That's actually enough for a small  
  HubSpot user (most have 1K-50K contacts).

  ---
  Simplified Plan: Free HubSpot Email Verifier

  If we narrow the scope to "free tool for HubSpot users only", the project becomes MUCH simpler:

  ┌──────────────────────────────────┐
  │   HubSpot User connects account  │
  │   (OAuth → HubSpot API)          │
  └───────────────┬──────────────────┘
                  │
                  ▼
  ┌──────────────────────────────────┐
  │   Pull contacts from HubSpot     │
  │   (HubSpot Contacts API - FREE)  │
  └───────────────┬──────────────────┘
                  │
                  ▼
  ┌──────────────────────────────────┐
  │   Run verification pipeline      │
  │   Syntax → Disposable → DNS →    │
  │   SMTP check (on our VPS)        │
  └───────────────┬──────────────────┘
                  │
                  ▼
  ┌──────────────────────────────────┐
  │   Write results back to HubSpot  │
  │   (Custom property: email_status)│
  │   valid / invalid / risky / etc. │
  └──────────────────────────────────┘

  What This Simplified Version Looks Like
  ┌──────────────────────────────────────────────────┬─────────────────────────────────────────┐
  │                     Feature                      │                Included                 │
  ├──────────────────────────────────────────────────┼─────────────────────────────────────────┤
  │ Connect HubSpot account (OAuth)                  │ Yes                                     │
  ├──────────────────────────────────────────────────┼─────────────────────────────────────────┤
  │ Auto-pull all contacts                           │ Yes                                     │
  ├──────────────────────────────────────────────────┼─────────────────────────────────────────┤
  │ Verify emails (syntax + disposable + DNS + SMTP) │ Yes                                     │
  ├──────────────────────────────────────────────────┼─────────────────────────────────────────┤
  │ Write result back to HubSpot as custom property  │ Yes                                     │
  ├──────────────────────────────────────────────────┼─────────────────────────────────────────┤
  │ Dashboard showing results                        │ Yes                                     │
  ├──────────────────────────────────────────────────┼─────────────────────────────────────────┤
  │ Bulk CSV upload                                  │ No (not needed — HubSpot IS the source) │
  ├──────────────────────────────────────────────────┼─────────────────────────────────────────┤
  │ API for external use                             │ No                                      │
  ├──────────────────────────────────────────────────┼─────────────────────────────────────────┤
  │ 85+ integrations                                 │ No (HubSpot only)                       │
  ├──────────────────────────────────────────────────┼─────────────────────────────────────────┤
  │ JavaScript widget                                │ No                                      │
  └──────────────────────────────────────────────────┴─────────────────────────────────────────┘
  Timeline for HubSpot-Only Version
  ┌────────┬────────────────────────────────────────┬─────────────────────────────────────┐
  │ Phase  │                  Time                  │                What                 │
  ├────────┼────────────────────────────────────────┼─────────────────────────────────────┤
  │ Week 1 │ Setup + verification engine            │ Syntax, disposable, DNS, basic SMTP │
  ├────────┼────────────────────────────────────────┼─────────────────────────────────────┤
  │ Week 2 │ HubSpot OAuth + contact pull           │ Connect account, fetch contacts     │
  ├────────┼────────────────────────────────────────┼─────────────────────────────────────┤
  │ Week 3 │ Run verifications + write results back │ Pipeline + HubSpot property update  │
  ├────────┼────────────────────────────────────────┼─────────────────────────────────────┤
  │ Week 4 │ Simple dashboard + polish              │ Show results, progress, summary     │
  └────────┴────────────────────────────────────────┴─────────────────────────────────────┘
  Total: ~4 weeks for a working HubSpot-only email verifier

  Cost Summary for HubSpot-Only Version
  ┌────────────────────┬──────────┬──────────┐
  │        Item        │ Monthly  │  Annual  │
  ├────────────────────┼──────────┼──────────┤
  │ VPS (Hetzner CX22) │ $4       │ $48      │
  ├────────────────────┼──────────┼──────────┤
  │ Everything else    │ $0       │ $0       │
  ├────────────────────┼──────────┼──────────┤
  │ Total              │ $4/month │ $48/year │
  └────────────────────┴──────────┴──────────┘
  ---
  So, To Answer Your Question Directly
  ┌────────────────────────────────────────┬─────────────────────────────────────────────────────────┐
  │                Question                │                         Answer                          │
  ├────────────────────────────────────────┼─────────────────────────────────────────────────────────┤
  │ Can we build it 100% free?             │ No — you need at least 1 VPS ($4/mo) for SMTP checks    │
  ├────────────────────────────────────────┼─────────────────────────────────────────────────────────┤
  │ Can we build it for $4/month?          │ Yes — HubSpot-only version, handles up to ~10K contacts │
  ├────────────────────────────────────────┼─────────────────────────────────────────────────────────┤
  │ Is HubSpot API free?                   │ Yes — free CRM gives full contact API access            │
  ├────────────────────────────────────────┼─────────────────────────────────────────────────────────┤
  │ Can we list it on HubSpot Marketplace? │ Yes, for free — and charge users later if we want       │
  ├────────────────────────────────────────┼─────────────────────────────────────────────────────────┤
  │ How long to build?                     │ ~4 weeks for HubSpot-only version                       │
  └────────────────────────────────────────┴─────────────────────────────────────────────────────────┘
  ---
  My Recommendation

  Start with the HubSpot-only free tool ($4/month server cost). If it gets traction, then expand to the full OutBounce 
  platform. This is a much smarter go-to-market:

  1. Build free HubSpot verifier (4 weeks)
  2. List on HubSpot Marketplace (free)
  3. Get users organically
  4. Add premium features / expand to full platform

  Want me to start building this HubSpot-only version?

  Sources:
  - https://developers.hubspot.com/apisbytier
  - https://developers.hubspot.com/docs/developer-tooling/platform/usage-guidelines
  - https://reacher.email/
  - https://github.com/reacherhq/check-if-email-exists
  - https://ecosystem.hubspot.com/marketplace/apps/zerobounce-email-validation
  - https://ecosystem.hubspot.com/marketplace/apps/marketing/email/blaze-verify
