import test from 'node:test'
import assert from 'node:assert'
import puppeteer from 'puppeteer'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

test('E2E integration test - Homepage and Monitoring availability', async (t) => {
    const artifactDir = resolve(process.cwd(), 'artifacts', 'e2e')
    mkdirSync(artifactDir, { recursive: true })

    // 1. Verify if the server is running on port 3000
    let serverRunning = false
    try {
        const res = await fetch('http://localhost:3000')
        if (res.status >= 200 && res.status < 500) {
            serverRunning = true
        }
    } catch (e) {
        // Connection refused
    }

    if (!serverRunning) {
        t.skip('Le serveur local Next.js (http://localhost:3000) n\'est pas démarré.')
        return
    }

    console.log('🚀 [E2E] Serveur détecté ! Démarrage des tests E2E avec Puppeteer...');
    
    const browser = await puppeteer.launch({ headless: true })
    const page = await browser.newPage()
    await page.setViewport({ width: 1200, height: 800 })

    try {
        // Test 1: Homepage
        console.log('  -> Chargement de la page d\'accueil...')
        await page.goto('http://localhost:3000/', { waitUntil: 'networkidle2' })
        
        // Assert title or key brand text
        const bodyText = await page.evaluate(() => document.body.innerText)
        assert.ok(
            bodyText.includes('RIGMARKET') || 
            bodyText.includes('BUILD') || 
            bodyText.includes('MON RIG') || 
            bodyText.includes('Hardware'), 
            'La page d\'accueil doit contenir les termes clés de RIGMARKET'
        )
        
        const screenshotPathHome = resolve(artifactDir, 'homepage.png')
        await page.screenshot({ path: screenshotPathHome })
        console.log(`  ✅ Page d'accueil validée. Capture d'écran : ${screenshotPathHome}`)

        // Test 2: Telemetry/Monitoring Page
        console.log('  -> Chargement de la page de monitoring...')
        await page.goto('http://localhost:3000/monitoring', { waitUntil: 'networkidle2' })
        
        // Wait for components to render
        await new Promise(resolve => setTimeout(resolve, 2000))
        
        const monitoringText = await page.evaluate(() => document.body.innerText)
        assert.ok(
            monitoringText.includes('MONITORING') || 
            monitoringText.includes('LATENCE') || 
            monitoringText.includes('Performance') ||
            monitoringText.includes('Base de données'), 
            'La page de monitoring doit contenir les termes de performances'
        )
        
        const screenshotPathMon = resolve(artifactDir, 'monitoring.png')
        await page.screenshot({ path: screenshotPathMon })
        console.log(`  ✅ Page de monitoring validée. Capture d'écran : ${screenshotPathMon}`)

    } finally {
        await browser.close()
    }
})
