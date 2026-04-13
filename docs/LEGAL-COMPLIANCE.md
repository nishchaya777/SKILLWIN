# SkillWin — Legal Compliance Framework (India)

**DISCLAIMER:** This document is based on law as understood through mid-2025. Indian gaming regulation is evolving rapidly. Engage a specialist gaming law firm (Khaitan & Co., Nishith Desai Associates, or Jay Sayta's practice) for a binding legal opinion before launch.

---

## 1. Skill-Based Gaming — Legal Foundation

### Public Gambling Act 1867 — Section 12 Exemption

**Section 12** exempts "games of mere skill" from the definition of gambling. This is the legal bedrock for SkillWin.

### Key Supreme Court Precedents

| Case | Year | Ruling |
|------|------|--------|
| **State of AP v. K. Satyanarayana** | 1968 | AIR 1968 SC 825 — Rummy is a game of skill, not gambling |
| **Dr. K.R. Lakshmanan v. State of TN** | 1996 | AIR 1996 SC 1153 — Established the **"predominance test"**: if skill predominates over chance, it's a game of skill |
| **Varun Gumber v. UT Chandigarh** | 2017 | CWP No. 7559 of 2017 (P&H HC) — Fantasy sports (Dream11) upheld as skill-based |
| **Gurdeep Singh Sachar v. Union of India** | 2019 | Criminal PIL No. 22/2019 (Bombay HC) — Reinforced skill game exemption |
| **Junglee Games v. State of TN** | 2021 | W.P. No. 18022/2021 (Madras HC) — Challenged state ban on skill games |

### Why SkillWin Qualifies as "Game of Skill"

- **Chess** — Universally recognized game of pure skill (FIDE, IOC)
- **Quiz** — Knowledge-based, zero randomness
- **Strategy games (Hive, Santorini)** — Deterministic board games, no hidden information
- **Card strategy** — No shuffling/dealing randomness, open information
- **Zero RNG** — No random number generation anywhere in gameplay
- **Multi-round tournaments** — Skill predominance strengthens over many games

---

## 2. State-Wise Restrictions

### BANNED — Must Geo-Block Users

| State | Law | Status |
|-------|-----|--------|
| **Telangana** | Telangana Gaming Act 2017 | Bans ALL online gaming for stakes |
| **Andhra Pradesh** | AP Gaming Act Amendment 2020 | Bans online gaming for stakes |
| **Assam** | Assam Game and Betting Act | Interpreted to include skill-based gaming for stakes |

### REGULATED — License Required

| State | Law | Action |
|-------|-----|--------|
| **Nagaland** | Prohibition of Gambling & Regulation of Online Games of Skill Act 2016 | Requires license (regime not fully operational) |
| **Meghalaya** | Regulation of Gaming Act 2021 | Licensing regime for online skill games |
| **Sikkim** | Online Gaming (Regulation) Act 2008 (amended) | Requires license |
| **Tamil Nadu** | TN Online Gaming Regulation Act 2025 | Restricts skill gaming — review before operating |

### AMBIGUOUS — Proceed with Caution

| State | Notes |
|-------|-------|
| **Odisha** | Odisha Prevention of Gambling Act 1955 doesn't clearly exempt online skill games |
| **Goa** | Casino-focused regulation; online skill gaming not specifically addressed |

### CLEARLY LEGAL

Maharashtra, Rajasthan, Punjab, Haryana, West Bengal, Gujarat, Madhya Pradesh, Delhi NCT, Chhattisgarh, Jharkhand, Himachal Pradesh, Uttarakhand, Bihar, Karnataka, Kerala (with caveats), Uttar Pradesh

### Implementation

- IP-based + GPS-based geofencing
- State declaration during registration
- Periodic re-verification
- Block tournament participation from restricted states
- Include clear Terms of Service restrictions

---

## 3. GST Compliance

### 28% GST on Full Face Value (October 2023 Amendment)

Per the **CGST (Amendment) Act 2023** and **51st GST Council Meeting**:

- **28% GST** on the **full face value** of entry fees (NOT just platform commission)
- Applies to ALL online gaming — skill-based and chance-based alike
- No distinction between skill/chance for GST purposes
- Classified under "actionable claims"

### Impact on Pricing

```
If Tournament Entry Fee = ₹1,000
  GST (28%) = ₹280
  Platform receives = ₹720 (net of GST)

If user pays ₹1,000 inclusive:
  Base fee = ₹781.25
  GST (28% of ₹781.25) = ₹218.75
  Total = ₹1,000
```

### GST Requirements

- Mandatory GST registration
- File GSTR-1 (monthly), GSTR-3B (monthly), annual returns
- Maintain detailed invoice records
- If operating from outside India: register as OIDAR service

### Property-as-Prize — GST Advance Ruling Needed

Since the prize is property (not cash), seek a **GST Advance Ruling** on:
1. Whether the fee constitutes consideration for an actionable claim
2. How GST applies when the prize is in-kind (property)
3. Stamp duty and GST interplay on property transfer

---

## 4. TDS — Section 194BA

### Key Provisions (Effective April 1, 2023)

| Parameter | Detail |
|-----------|--------|
| **Section** | 194BA, Income Tax Act 1961 |
| **TDS Rate** | **30%** + surcharge + 4% cess (effective ~31.2%) |
| **On What** | **Net winnings** from online games |
| **Net Winnings** | Total winnings − entry/deposit amount for that game |
| **Threshold** | Effectively **no minimum threshold** (old ₹10,000 under 194B does NOT apply) |
| **When Deducted** | At time of (a) withdrawal, or (b) end of financial year — whichever is earlier |
| **PAN Required** | Yes. Without PAN, TDS still at 30% (194BA already provides for 30%) |
| **Returns** | Quarterly TDS returns. Issue Form 26QC to winners |

### Property Prize — TDS Challenge

When winnings are **in-kind (property)**, TDS cannot be deducted from the prize itself.

**Resolution:** The winner must **pay TDS equivalent in cash** before claiming the property, OR the platform must gross up the tax.

### Winner's Tax Liability

- Taxed under **Section 115BBJ** at flat **30%** + surcharge + cess
- **No deduction for expenses** allowed (Section 58(4))
- Entry fee CANNOT be claimed as expense against winnings

### Example: ₹1 Crore Property Prize

| Cost Element | Amount |
|-------------|--------|
| Property Fair Market Value | ₹1,00,00,000 |
| TDS at ~31.2% | ₹31,20,000 |
| Stamp Duty (~5%) | ₹5,00,000 |
| Registration Charges (~1%) | ₹1,00,000 |
| Legal/Conveyancing Fees | ₹50,000 |
| **Total Winner Must Pay** | **₹37,70,000** |

**The winner needs ~₹38 lakhs in cash to claim a ₹1 crore property.** This MUST be prominently disclosed before tournament registration.

---

## 5. KYC / AML Requirements

### Tiered KYC Implementation

| Level | When Required | Documents |
|-------|---------------|-----------|
| **Basic KYC** | At registration | Phone OTP, Email, Name, DOB (18+ check) |
| **Full KYC** | Before paid tournament entry (>₹500) | Aadhaar (eKYC), PAN card, Address proof |
| **Enhanced KYC** | Before prize claim (especially property) | Video KYC, bank account verification, source of funds |

### Legal Basis

- **IT (Intermediary Guidelines) Rules 2021 (amended 2023)** — online gaming intermediaries must verify identity, age, residence
- **PMLA 2002** — platforms handling large sums should implement voluntary AML compliance
- **Contract Act 1872** — agreements with minors are void (mandatory 18+ verification)

### AML Obligations

- Customer Due Diligence (CDD) for all users
- Suspicious Transaction Reporting (STR) to **FIU-IND**
- Record keeping for **5 years**
- Monitor for unusual patterns (rapid deposits/withdrawals, structuring)

---

## 6. RBI Guidelines & Payment Restrictions

### Payment Aggregator (PA) License

- Payment partner (Razorpay) must have **RBI PA authorization**
- Platform CANNOT directly handle payment processing

### Merchant Category Code (MCC)

- Avoid **MCC 7995** (Betting/Casino Gambling) — causes automatic blocks
- Use appropriate MCC: **7994** (Video Game Arcades) or general services code
- Work with Razorpay to ensure correct categorization

### Wallet System — PPI License

**CRITICAL:** If operating an in-app wallet, it may be classified as a **Prepaid Payment Instrument (PPI)** under RBI regulations.

**Options:**
1. Obtain PPI license from RBI (expensive, lengthy process)
2. Use **Razorpay Smart Collect** (virtual accounts) — platform doesn't hold funds
3. **Escrow arrangement** through payment gateway — recommended for MVP

### UPI Restrictions

- Some banks restrict UPI to gaming platforms
- Classify as "skill-based competition" (not "gaming/gambling") in UPI merchant verification
- Consider multiple payment methods (UPI, cards, net banking) for redundancy

### Credit Card Restrictions

- RBI has restricted credit cards for online gaming in certain contexts
- Support: Debit cards, UPI, Net banking as primary methods

---

## 7. FEMA Considerations

### FDI in Skill-Based Gaming

- FDI permitted under **automatic route** with no sectoral cap (classified as "Other Services")
- FDI in **gambling/betting** is prohibited — skill classification is critical
- If company has foreign shareholders: comply with FC-GPR filings

### Foreign/NRI Winners

| Winner Type | Can Receive Property? |
|-------------|----------------------|
| Indian Resident | Yes — full eligibility |
| NRI/PIO | Yes — residential & commercial property |
| Foreign National | Restricted — cannot acquire agricultural land, farmhouse. Residential/commercial has restrictions |

**Recommendation:** Limit tournament participation to Indian residents for MVP. Expand to NRIs in Phase 2.

---

## 8. Property Transfer — Legal Requirements

### Transfer Process

1. **Title Verification** — 30-year title search, encumbrance certificate
2. **Instrument Type** — "Prize Award Deed" (conveyance deed stating property transferred as competition prize)
3. **Registration** — Mandatory under Registration Act 1908 at Sub-Registrar's office
4. **Stamp Duty** — State-specific (3-8% of market value / circle rate)
5. **RERA Compliance** — If under-construction, must be RERA-registered
6. **Occupancy Certificate** — Required for completed units

### Stamp Duty by State (Indicative)

| State | Rate |
|-------|------|
| Maharashtra | 5-6% |
| Karnataka | 5% |
| Delhi | 4-6% |
| Rajasthan | 4-6% |
| Tamil Nadu | 7% |
| Uttar Pradesh | 5-7% |
| Haryana | 5-7% |

### Property Holding Strategy

- Platform holds property in its name (or via SPV) until tournament concludes
- **Title insurance** recommended for all prize properties
- Property must be free from encumbrances (liens, mortgages, litigation)
- Consider **escrow arrangement** — property in trust during tournament

### State-Specific Ownership Restrictions

Some states restrict property ownership:
- **Himachal Pradesh, Uttarakhand** — Non-residents can't buy agricultural land
- **Goa** — Restrictions for non-Goans (certain property types)
- Build fallback into Terms of Service (cash equivalent / alternate property)

---

## 9. Structuring "Tournament Participation Fee" (Not Betting)

### The Critical Legal Distinction

| Element | Tournament Fee (LEGAL) | Bet/Wager (ILLEGAL) |
|---------|----------------------|---------------------|
| **Nature** | Fixed fee for competition entry | Stake on uncertain outcome |
| **Prize** | Pre-determined, announced before entry | Variable, depends on pool |
| **Outcome** | Determined by skill | Determined by chance |
| **Platform Role** | Tournament organizer | Wagering facilitator |

### Required Structuring

1. **Fixed entry fee** — does not vary with participant count
2. **Pre-announced prize** — property announced BEFORE tournament opens
3. **Fee = service charge** — for organizing, hosting, administering tournament
4. **Prize = platform's reward** — NOT funded by pooling entry fees
5. **Avoid "pool prize" language** — say "prize sponsored by platform"
6. **Transparent rules** — published before registration
7. **Multi-round format** — strengthens skill predominance argument

### Recommended Terms of Service Language

```
1. The Platform is a technology service provider organizing skill-based
   competitive tournaments. The Platform is NOT a gambling operator.

2. The Tournament Participation Fee is consideration for the Platform's
   services including tournament organization, matchmaking, score
   verification, and prize fulfilment. This fee is NOT a bet or wager.

3. All prizes are awarded by [Company Name] from its own resources as
   a reward for demonstrated skill. Prizes are NOT funded by pooling
   participants' entry fees.

4. The outcome of every tournament is determined exclusively by
   participants' skill, knowledge, and performance. No element of
   chance or randomness influences the outcome.
```

---

## 10. Mandatory Platform Disclaimers

### A. Skill Declaration (Homepage)

> This platform offers skill-based competitive tournaments. All games are games of skill as defined under the Public Gambling Act, 1867 (Section 12) and as interpreted by the Supreme Court in State of AP v. K. Satyanarayana (1968) and Dr. K.R. Lakshmanan v. State of TN (1996). No element of chance or randomness determines any outcome.

### B. Geographic Restriction

> This platform is NOT available to residents of Telangana, Andhra Pradesh, Assam, Sikkim, Nagaland, and other restricted states. Users from these states are prohibited from participating in paid tournaments.

### C. Age Restriction

> Restricted to persons aged 18+. By registering, you confirm you are at least 18 years old. Minors are strictly prohibited.

### D. Financial Risk

> Tournament participation involves financial risk. The participation fee is non-refundable once the tournament commences. Winning depends entirely on your skill and is not guaranteed. Participate responsibly.

### E. Tax Notice

> Winnings are subject to TDS under Section 194BA at 30% (+ surcharge/cess) on net winnings. Winners must declare winnings in income tax returns.

### F. Property Prize Notice

> Where the prize is property, the winner is responsible for: stamp duty, registration charges, TDS payment, legal fees, and all costs associated with property transfer. The platform facilitates transfer but does not guarantee timeline.

### G. No Gambling Declaration

> This platform does NOT offer gambling, betting, or wagering. All competitions are skill-based tournaments with pre-determined entry fees and prizes. No RNG influences any outcome.

---

## 11. Pre-Launch Compliance Checklist

### CRITICAL (Must Have Before Launch)

| # | Action | Status |
|---|--------|--------|
| 1 | Incorporate Indian Private Limited Company | ☐ |
| 2 | Obtain legal opinion confirming "game of skill" classification | ☐ |
| 3 | Implement geo-blocking for restricted states | ☐ |
| 4 | Register for GST | ☐ |
| 5 | Implement 28% GST on entry fees | ☐ |
| 6 | Implement Section 194BA TDS compliance (30% on net winnings) | ☐ |
| 7 | Implement full KYC (Aadhaar + PAN) before paid participation | ☐ |
| 8 | Partner with RBI-authorized Payment Aggregator | ☐ |
| 9 | Draft and publish Terms of Service with all disclaimers | ☐ |
| 10 | Draft and publish Privacy Policy (DPDP Act 2023 compliant) | ☐ |
| 11 | Implement 18+ age verification | ☐ |
| 12 | Escrow account for user funds (via payment gateway) | ☐ |

### HIGH PRIORITY

| # | Action | Status |
|---|--------|--------|
| 13 | Engage property lawyers for prize property states | ☐ |
| 14 | Build TDS/tax calculation into prize claim workflow | ☐ |
| 15 | Obtain title insurance for prize properties | ☐ |
| 16 | Security audit (VAPT) | ☐ |
| 17 | Implement responsible gaming features | ☐ |
| 18 | Appoint Data Protection Officer (DPDP Act) | ☐ |

### MEDIUM PRIORITY

| # | Action | Status |
|---|--------|--------|
| 19 | Join Self-Regulatory Body (SRB) under IT Rules | ☐ |
| 20 | File GST advance ruling for property-as-prize taxation | ☐ |
| 21 | Implement FIU-IND suspicious transaction reporting | ☐ |
| 22 | Set up quarterly TDS return filing process | ☐ |

### POST-LAUNCH (Ongoing)

| # | Action | Frequency |
|---|--------|-----------|
| 23 | File GST returns | Monthly |
| 24 | File TDS returns | Quarterly |
| 25 | Financial audit | Annual |
| 26 | Security audit | Quarterly |
| 27 | Monitor state-level regulatory changes | Ongoing |
| 28 | Respond to DPDP data requests | Within 72 hours |
| 29 | Retain game logs for dispute resolution | 3 years |
| 30 | Report suspicious transactions to FIU-IND | As needed |

---

## 12. Key Legal Citations

1. **Public Gambling Act, 1867** — Section 12 (skill exemption)
2. **State of AP v. K. Satyanarayana** — AIR 1968 SC 825
3. **Dr. K.R. Lakshmanan v. State of TN** — AIR 1996 SC 1153
4. **Varun Gumber v. UT Chandigarh** — CWP No. 7559/2017 (P&H HC)
5. **Income Tax Act, 1961** — Sections 194BA, 115BBJ, 58(4)
6. **CGST (Amendment) Act, 2023** — 28% GST on online gaming
7. **Transfer of Property Act, 1882** — Sections 5, 17, 54
8. **Registration Act, 1908** — Section 17 (compulsory registration)
9. **FEMA, 1999** — FDI Policy; Schedule 1 (prohibited sectors)
10. **IT (Intermediary Guidelines) Rules, 2021** (amended 2023)
11. **PMLA, 2002** — AML/KYC obligations
12. **RERA, 2016** — Real estate transfer compliance
13. **Digital Personal Data Protection Act, 2023** — Data privacy
14. **Indian Contract Act, 1872** — Section 11 (minor's agreements void)
