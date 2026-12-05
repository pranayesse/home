# Secure by Build: SCCM Task Sequences with BitLocker and Security Baselines

The best time to secure an endpoint is before anyone logs into it. If every device leaves the build process encrypted, baselined and patched, you don't spend the next three years chasing drift on individual machines.

I've built SCCM (Configuration Manager) task sequences for Windows OS deployment that do exactly that: standard image, drivers, BitLocker and security baselines in one automated flow. Here's how they're put together.

---

## The building blocks

| Component | Purpose |
|---|---|
| **Boot image** (WinPE) | Starts the deployment, needs storage and network drivers |
| **OS image** (WIM) | Clean Windows image, ideally built and captured automatically |
| **Driver packages** | Per hardware model, applied based on WMI model detection |
| **Task sequence** | The ordered steps of the build |
| **Applications / packages** | Agents and software installed during build |
| **Configuration baselines / GPO / Intune** | Settings applied during and after build |

---

## A secure task sequence, step by step

### 1. Pre-flight checks (WinPE)
- Check **TPM is present and enabled**, and **UEFI + Secure Boot** are on. Fail the build otherwise. You can't do strong BitLocker without them.
- Partition the disk for UEFI.

### 2. Pre-provision BitLocker (WinPE)
The **Pre-provision BitLocker** step encrypts used disk space while still in WinPE, before the OS is even applied. It makes encryption fast and means the disk is never fully unencrypted with data on it.

### 3. Apply the OS image and drivers
- Apply the WIM.
- Apply the right **driver package** using a WMI condition:

```
SELECT * FROM Win32_ComputerSystem WHERE Model LIKE "%Latitude 5440%"
```

Driver packages per model are much more reliable than auto-applying drivers from a big shared store.

### 4. Join the domain into the right OU
Put new machines in a **staging OU** with build-time GPOs, or straight into the workstation OU if baselines apply there. Use a dedicated domain join account that can *only* join computers to that OU.

### 5. Install the security stack
- EDR agent (onboarded during build, so the device is never unprotected on the network)
- Configuration Manager client
- Any VPN or certificate enrollment needed for the device

### 6. Enable BitLocker
The **Enable BitLocker** step turns on protection with the TPM (TPM-only or TPM + PIN depending on your risk tolerance) and **backs up the recovery key** to AD DS or Entra ID / Configuration Manager. Check the recovery key escrow actually worked. A device whose key isn't escrowed is a device you'll have to wipe the first time it asks for recovery.

### 7. Apply security baselines
- **Microsoft security baselines** / CIS benchmarks through GPO, or Intune security baselines for co-managed devices
- Local admin handled by **Windows LAPS**
- Disable legacy protocols (SMBv1, NTLMv1, old TLS)
- Credential Guard, Attack Surface Reduction rules, Defender settings

### 8. Patch before handover
Install updates during the task sequence (software updates step, run twice to catch updates that need other updates first). Handing over a device that's three months behind on patches defeats the point.

### 9. Verify and tag
Final steps check: BitLocker on and key escrowed, EDR running, baselines applied. Write a build version and date to the registry so you can report on how devices were built.

---

## Making it maintainable

- **Build and capture the reference image automatically** on a schedule so it doesn't drift months behind.
- **Version the task sequence** and keep a changelog.
- **Test on every hardware model** before production. Drivers are the most common failure.
- **Logs**: `smsts.log` is where you'll find out why step 14 failed. Know where it is in each phase (WinPE vs full OS).

---

## Where Intune fits

Many organizations are moving to **Windows Autopilot + Intune** for new devices, especially for remote workers: the device ships straight to the user and configures itself from the cloud. The same principles apply:

- Encryption enforced before user data exists
- Security baselines and compliance policies from first boot
- EDR onboarded during setup
- Compliance status feeding **Conditional Access**, so a device that isn't compliant can't reach corporate data

SCCM task sequences are still very common for on-prem builds and reimaging, and co-management lets you use both.

---

## Why security teams should care

A consistent, secure build:

- Shrinks the attack surface on day one
- Makes **detection easier**, because every device looks the same and deviations stand out
- Makes **incident response faster**, because you can reimage a compromised device to a known-good state quickly
- Turns compliance evidence (encryption, baselines) into a report instead of a project

Security that's built in from the start is much cheaper than adding it to each device later.
