"""Check both sides of each m arch from the workshop's quadratic points."""
import json,runpy,sys

qa=runpy.run_path('tests/check-latin.py')
failures=[]
count=0
for group,file,records in json.load(sys.stdin):
    for width,points in enumerate(records,65):
        pen=qa['SampledContours']()
        pen.moveTo(tuple(points[:2]))
        assert points[2]==1 and points[-1]==3
        controls=[]
        for i in range(3,len(points),3):
            p=tuple(points[i:i+2])
            if not points[i+2]&1:
                controls.append(p)
            elif controls:
                pen.qCurveTo(*controls,p)
                controls=[]
            else:
                pen.lineTo(p)
        assert not controls
        pen.closePath()
        qa['check_contours'](pen.rings,lambda error: failures.append((group,file,width,error)))
        count+=1
print(count,'m contours checked,',len(failures),'findings',failures[:4])
assert count==1220 and not failures
