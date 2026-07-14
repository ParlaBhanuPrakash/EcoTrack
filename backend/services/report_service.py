import io
import datetime
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch

def generate_pdf_report(user, activities, suggestions):
    """
    Generates a PDF report containing carbon stats, trends, equivalents,
    and AI recommendations, and returns it as a bytes buffer.
    """
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=54,
        leftMargin=54,
        topMargin=54,
        bottomMargin=54
    )
    
    # Predefined Styles
    styles = getSampleStyleSheet()
    
    # Custom styles
    primary_color = colors.HexColor("#0f3a20")  # Dark Forest Green
    secondary_color = colors.HexColor("#2ecc71") # Mint Green
    text_color = colors.HexColor("#2c3e50")     # Slate Gray
    
    title_style = ParagraphStyle(
        'ReportTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=24,
        textColor=primary_color,
        spaceAfter=15,
        alignment=0 # Left align
    )
    
    subtitle_style = ParagraphStyle(
        'ReportSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=12,
        textColor=secondary_color,
        spaceAfter=25
    )
    
    section_heading = ParagraphStyle(
        'SectionHeading',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=14,
        textColor=primary_color,
        spaceBefore=15,
        spaceAfter=10
    )
    
    body_style = ParagraphStyle(
        'ReportBody',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        textColor=text_color,
        leading=14,
        spaceAfter=8
    )
    
    body_bold = ParagraphStyle(
        'ReportBodyBold',
        parent=body_style,
        fontName='Helvetica-Bold'
    )

    story = []
    
    # --- Header Band ---
    story.append(Paragraph("EcoTrack – Carbon Footprint Report", title_style))
    today_str = datetime.date.today().strftime("%B %d, %Y")
    story.append(Paragraph(f"Generated on {today_str} | Sustainability Analytics", subtitle_style))
    story.append(Spacer(1, 0.1 * inch))
    
    # --- User Profile Section ---
    story.append(Paragraph("1. User Profile & Summary Settings", section_heading))
    user_info = [
        [Paragraph("User Name:", body_bold), Paragraph(user.get("name", "N/A"), body_style),
         Paragraph("Email Address:", body_bold), Paragraph(user.get("email", "N/A"), body_style)],
        [Paragraph("Daily Budget:", body_bold), Paragraph(f"{user.get('carbonBudget', 5.0):.2f} kg CO2e", body_style),
         Paragraph("Current Streak:", body_bold), Paragraph(f"{user.get('streakCount', 0)} Days", body_style)]
    ]
    t_user = Table(user_info, colWidths=[1.2*inch, 2.0*inch, 1.2*inch, 2.0*inch])
    t_user.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('LINEBELOW', (0,-1), (-1,-1), 1, colors.HexColor("#eef2f3")),
    ]))
    story.append(t_user)
    story.append(Spacer(1, 0.2 * inch))

    # --- Calculations & Statistics ---
    # Retrieve activities and perform calculations
    total_emissions = sum(float(a["emissionValue"]) for a in activities)
    num_days = len(set(a["date"] for a in activities)) if activities else 1
    daily_average = total_emissions / num_days if activities else 0.0
    
    travel_emissions = sum(float(a["emissionValue"]) for a in activities if a["category"] == "travel")
    food_emissions = sum(float(a["emissionValue"]) for a in activities if a["category"] == "food")
    energy_emissions = sum(float(a["emissionValue"]) for a in activities if a["category"] == "energy")
    
    # Group emissions by day to find best and worst day
    daily_totals = {}
    for a in activities:
        d = a["date"]
        daily_totals[d] = daily_totals.get(d, 0.0) + float(a["emissionValue"])
        
    best_day_date = min(daily_totals, key=daily_totals.get) if daily_totals else "N/A"
    best_day_value = daily_totals[best_day_date] if daily_totals else 0.0
    
    worst_day_date = max(daily_totals, key=daily_totals.get) if daily_totals else "N/A"
    worst_day_value = daily_totals[worst_day_date] if daily_totals else 0.0
    
    story.append(Paragraph("2. Emission Metrics Summary", section_heading))
    metrics_info = [
        [Paragraph("Metric", body_bold), Paragraph("Value", body_bold), Paragraph("Description", body_bold)],
        [Paragraph("Total Logged Emissions", body_style), Paragraph(f"{total_emissions:.2f} kg CO2e", body_style), Paragraph("Total emissions accumulated across all active logs.", body_style)],
        [Paragraph("Daily Average Emissions", body_style), Paragraph(f"{daily_average:.2f} kg CO2e", body_style), Paragraph("Average daily emission based on active log days.", body_style)],
        [Paragraph("Best Day (Lowest)", body_style), Paragraph(f"{best_day_value:.2f} kg CO2e ({best_day_date})", body_style), Paragraph("Day with the lowest carbon footprint logged.", body_style)],
        [Paragraph("Worst Day (Highest)", body_style), Paragraph(f"{worst_day_value:.2f} kg CO2e ({worst_day_date})", body_style), Paragraph("Day with the highest carbon footprint logged.", body_style)]
    ]
    t_metrics = Table(metrics_info, colWidths=[1.8*inch, 2.0*inch, 2.6*inch])
    t_metrics.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#f8f9fa")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#dcdde1")),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('PADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t_metrics)
    story.append(Spacer(1, 0.2 * inch))

    # --- Environmental Equivalents ---
    # Trees required: 1 tree offsets ~20 kg CO2e per year.
    # Driving equivalent: 1 km driving in Petrol Car = 0.18 kg CO2e.
    # Electricity equivalent: 1 kWh grid electricity = 0.385 kg CO2e.
    trees_offset = total_emissions / 20.0
    driving_equiv = total_emissions / 0.18
    electricity_equiv = total_emissions / 0.385
    
    story.append(Paragraph("3. Environmental Impact Equivalents", section_heading))
    story.append(Paragraph("How your accumulated emissions compare to real-world impact benchmarks:", body_style))
    
    equiv_data = [
        [Paragraph("Environmental Benchmark", body_bold), Paragraph("Equivalent Quantity", body_bold), Paragraph("Eco-Action Description", body_bold)],
        [Paragraph("Trees Required to Offset", body_style), Paragraph(f"{trees_offset:.2f} Trees", body_style), Paragraph("Number of mature trees growing for a year needed to absorb this carbon.", body_style)],
        [Paragraph("Distance Driven", body_style), Paragraph(f"{driving_equiv:.1f} Kilometers", body_style), Paragraph("Equivalent distance driven in a standard petrol passenger car.", body_style)],
        [Paragraph("Electricity Consumed", body_style), Paragraph(f"{electricity_equiv:.1f} kWh", body_style), Paragraph("Equivalent electrical grid energy usage in an average household.", body_style)]
    ]
    t_equiv = Table(equiv_data, colWidths=[2.0*inch, 1.8*inch, 2.6*inch])
    t_equiv.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#f8f9fa")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#dcdde1")),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('PADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t_equiv)
    story.append(Spacer(1, 0.2 * inch))
    
    # --- Category Breakdown ---
    story.append(Paragraph("4. Footprint Category Breakdown", section_heading))
    breakdown_data = [
        [Paragraph("Emission Category", body_bold), Paragraph("Absolute Value (kg CO2e)", body_bold), Paragraph("Percentage Contribution", body_bold)],
        [Paragraph("Travel (Transport & Commute)", body_style), Paragraph(f"{travel_emissions:.2f} kg", body_style), Paragraph(f"{(travel_emissions/total_emissions*100):.1f}%" if total_emissions else "0.0%", body_style)],
        [Paragraph("Food (Dietary Choices)", body_style), Paragraph(f"{food_emissions:.2f} kg", body_style), Paragraph(f"{(food_emissions/total_emissions*100):.1f}%" if total_emissions else "0.0%", body_style)],
        [Paragraph("Energy (Appliance & Grid)", body_style), Paragraph(f"{energy_emissions:.2f} kg", body_style), Paragraph(f"{(energy_emissions/total_emissions*100):.1f}%" if total_emissions else "0.0%", body_style)]
    ]
    t_breakdown = Table(breakdown_data, colWidths=[2.2*inch, 2.0*inch, 2.2*inch])
    t_breakdown.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#f8f9fa")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#dcdde1")),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('PADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t_breakdown)
    story.append(Spacer(1, 0.3 * inch))
    
    # Page Break for AI recommendations
    story.append(PageBreak())
    
    # --- AI Recommendations Section ---
    story.append(Paragraph("5. AI-Powered Sustainability Suggestions", section_heading))
    story.append(Paragraph("Customized advice generated based on your emission trends:", body_style))
    story.append(Spacer(1, 0.05 * inch))
    
    recs = suggestions.get("recommendations", []) if suggestions else []
    if recs:
        for idx, rec in enumerate(recs):
            habit = rec.get("habitChange", "")
            savings = rec.get("estimatedSavings", 0.0)
            diff = rec.get("difficulty", "Easy")
            impact = rec.get("impactScore", 70)
            
            rec_body = f"<b>Suggestion {idx+1}:</b> {habit}<br/>" \
                       f"<i>Estimated Daily CO2 Savings:</i> {savings:.2f} kg CO2e | " \
                       f"<i>Difficulty:</i> {diff} | " \
                       f"<i>Impact Score:</i> {impact}/100"
            story.append(Paragraph(rec_body, body_style))
            story.append(Spacer(1, 0.1 * inch))
    else:
        story.append(Paragraph("No suggestions generated yet. Log activities regularly to receive AI recommendations.", body_style))
        
    story.append(Spacer(1, 0.4 * inch))
    
    # Footer Statement
    story.append(Paragraph("Thank you for using EcoTrack to monitor and manage your environmental footprint. Small steps lead to massive global changes. Keep tracking and reduction alive!", body_style))
    
    # Build Document
    doc.build(story)
    
    buffer.seek(0)
    pdf_bytes = buffer.getvalue()
    buffer.close()
    return pdf_bytes
