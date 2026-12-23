cd guide
npm run preview:local -- --commit "$(git rev-parse HEAD)" > ../preview.log 2>&1
code=$?
cd ..
sed -E 's/\x1b\[[0-9;]*m//g' preview.log > plain.log
{
  echo "exit code $code"
  grep -oE "src/[a-z0-9-]+/(en|ar)/[A-Za-z0-9_/.-]+:[0-9]+:[0-9]+ - error [A-Z]+[0-9]*: .{0,230}" plain.log | sort -u
  grep -E "^(HW[A-Z]+-|preview:|  - |\[[0-9]+)" plain.log | grep -v "without findings" | cut -c1-420 | sort -u | head -120
  echo '--- the end'
  grep -v "without findings" plain.log | tail -25 | cut -c1-500
} > try.log
cat try.log
exit $code
